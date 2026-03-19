from datetime import datetime, timezone
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, and_, or_
from fastapi import HTTPException, status
from typing import List, Optional, Dict, Any
from uuid import uuid4, UUID
import random

from app.db.models.assessment import Question, CodingTestCase, TestBlueprint, BlueprintSection, QuestionBank, Assessment, AttemptAnswer
from app.db.models.user import User
from app.schemas.assessment import (
    QuestionCreate, QuestionUpdate, CodingTestCaseCreate,
    QuestionPoolStats, TestGenerationRequest, GeneratedTest, TestQuestion,
    QuestionWithTestCasesResponse, QuestionSearchFilters, CodingTestCaseResponse
)

class QuestionService:
    @staticmethod
    def create_question(question_data: QuestionCreate, creator_id: int, db: Session) -> Question:
        """Create a new question."""
        # Validate that options are provided for MCQ questions
        if question_data.section_type in ['aptitude', 'quantitative', 'technical_mcq', 'english', 'technical', 'mixed'] and not question_data.options:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Options are required for {question_data.section_type} questions"
            )

        # Validate that time limits are provided for coding questions
        if question_data.section_type == 'coding' and not question_data.time_limit_seconds:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Time limit is required for coding questions"
            )

        correct_answer_data = dict(question_data.correct_answer or {})
        if question_data.section_type == 'coding' and question_data.code_templates:
            correct_answer_data = dict(correct_answer_data)
            correct_answer_data['code_templates'] = question_data.code_templates

        db_question = Question(
            section_type=question_data.section_type,
            question_text=question_data.question_text,
            options=question_data.options,
            code_templates=question_data.code_templates,
            correct_answer=correct_answer_data,
            explanation=question_data.explanation,
            difficulty=question_data.difficulty,
            skills=question_data.skills,
            topics=question_data.topics,
            time_limit_seconds=question_data.time_limit_seconds,
            memory_limit_mb=question_data.memory_limit_mb,
            created_by=creator_id
        )

        try:
            db.add(db_question)
            db.flush()  # Get the question ID for test cases

            # Add coding test cases if provided
            if question_data.test_cases:
                for tc_data in question_data.test_cases:
                    test_case = CodingTestCase(
                        question_id=db_question.id,
                        input_data=tc_data.input_data,
                        expected_output=tc_data.expected_output,
                        is_hidden=tc_data.is_hidden,
                        time_limit_seconds=tc_data.time_limit_seconds
                    )
                    db.add(test_case)

            db.commit()
            db.refresh(db_question)
            return db_question
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to create question: {str(e)}"
            )

    @staticmethod
    def get_questions(
        db: Session,
        filters: QuestionSearchFilters = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[Question]:
        """Get questions with optional filtering."""
        query = db.query(Question)

        if filters:
            if filters.section_type:
                query = query.filter(Question.section_type == filters.section_type)
            if filters.difficulty:
                query = query.filter(Question.difficulty == filters.difficulty)
            if filters.skills:
                # Filter questions that have any of the specified skills
                # In SQLite, JSON column contains strings or objects. Using contains might need adjustment if not PostgreSQL.
                # Assuming JSON array for simplicity
                skill_filters = [Question.skills.contains([skill]) for skill in filters.skills]
                query = query.filter(or_(*skill_filters))
            if filters.topics:
                topic_filters = [Question.topics.contains([topic]) for topic in filters.topics]
                query = query.filter(or_(*topic_filters))
            if filters.is_active is not None:
                query = query.filter(Question.is_active == filters.is_active)

        return query.offset(skip).limit(limit).all()

    @staticmethod
    def get_question_by_id(question_id: UUID, db: Session, include_hidden: bool = False) -> Question:
        """Get a question by ID."""
        question = db.query(Question).filter(Question.id == question_id).first()
        if not question:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Question not found"
            )

        # Load test cases if it's a coding question
        if question.section_type == 'coding':
            test_cases_query = db.query(CodingTestCase).filter(
                CodingTestCase.question_id == question_id
            )
            if not include_hidden:
                test_cases_query = test_cases_query.filter(CodingTestCase.is_hidden == False)

            question.test_cases = test_cases_query.all()

        return question

    @staticmethod
    def get_or_generate_test(attempt_id: UUID, blueprint_id: UUID, candidate_id: int, db: Session, assessment_id: Optional[UUID] = None, blueprint_obj: Optional[TestBlueprint] = None) -> GeneratedTest:
        """Fetch existing test questions for an attempt or generate new ones if none exist."""
        # 1. Check if we already have assigned questions for this attempt
        existing_answers = db.query(AttemptAnswer).filter(AttemptAnswer.attempt_id == attempt_id).all()
        
        # Use provided blueprint object or fetch it
        blueprint = blueprint_obj
        if not blueprint:
            blueprint = (
                db.query(TestBlueprint)
                .options(joinedload(TestBlueprint.sections))
                .filter(TestBlueprint.id == blueprint_id)
                .first()
            )
        
        if not blueprint:
            raise HTTPException(status_code=404, detail="Blueprint not found")

        assessment = None
        if assessment_id:
            assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()

        if existing_answers:
            # Reconstruct the test from existing answers
            sections_data = {}
            total_q = 0
            
            # Map questions to their sections
            q_ids = [a.question_id for a in existing_answers]
            # Fetch all questions and their test cases in one go
            questions = db.query(Question).options(joinedload(Question.test_cases)).filter(Question.id.in_(q_ids)).all()
            q_map = {q.id: q for q in questions}
            
            for section in blueprint.sections:
                section_questions = []
                # Filter answers for this section and sort by their creation time to maintain order
                section_answers = [a for a in existing_answers if str(a.section_id) == str(section.id)]
                
                for ans in section_answers:
                    q = q_map.get(ans.question_id)
                    if q:
                        # Create a student-safe version of the question
                        # Filter out hidden test cases
                        student_test_cases = [
                            tc for tc in q.test_cases if not tc.is_hidden
                        ] if q.test_cases else []
                        
                        # Use a dict for now or create a dedicated schema
                        # We want to EXCLUDE correct_answer but INCLUDE explanation if the company wants it
                        q_res = QuestionWithTestCasesResponse.from_orm(q)
                        q_res.correct_answer = {} # MASK IT
                        q_res.test_cases = [CodingTestCaseResponse.from_orm(tc) for tc in student_test_cases]

                        section_questions.append(TestQuestion(
                            question_id=q.id,
                            question=q_res,
                            order=len(section_questions) + 1,
                            section_id=section.id
                        ))
                
                sections_data[section.section_name] = section_questions
                total_q += len(section_questions)
                
            return GeneratedTest(
                test_id=str(attempt_id),
                blueprint_id=blueprint_id,
                candidate_id=candidate_id,
                sections=sections_data,
                total_questions=total_q,
                generated_at=datetime.now(timezone.utc)
            )

        # 2. No existing questions, generate new ones
        sections_data = {}
        total_q = 0
        new_answers = []
        
        for section in blueprint.sections:
            query = db.query(Question).options(joinedload(Question.test_cases)).filter(
                Question.section_type == section.section_type,
                Question.is_active == True
            )
            
            if section.question_bank_id:
                query = query.join(Question.question_banks).filter(QuestionBank.id == section.question_bank_id)
            
            # Efficiently select random questions using primary keys
            question_ids = query.with_entities(Question.id).all()
            if len(question_ids) < section.question_count:
                selected_ids = [qid[0] for qid in question_ids]
            else:
                selected_ids = random.sample([qid[0] for qid in question_ids], section.question_count)
            
            selected = query.filter(Question.id.in_(selected_ids)).all()
            
            if not selected:
                sections_data[section.section_name] = []
                continue

            test_questions = []
            for i, q in enumerate(selected):
                # Prepare answer records
                new_answers.append(AttemptAnswer(
                    attempt_id=attempt_id,
                    question_id=q.id,
                    section_id=section.id,
                    answer_data=None
                ))
                
                # Filter out hidden test cases
                student_test_cases = [
                    tc for tc in q.test_cases if not tc.is_hidden
                ] if q.test_cases else []
                
                # Secure the response
                q_res = QuestionWithTestCasesResponse.from_orm(q)
                q_res.correct_answer = {} # MASK IT
                q_res.test_cases = [CodingTestCaseResponse.from_orm(tc) for tc in student_test_cases]
                
                # Shuffle options if configured
                if assessment and assessment.shuffle_options and q_res.options:
                    opts = list(q_res.options.items())
                    random.shuffle(opts)
                    q_res.options = dict(opts)

                test_questions.append(TestQuestion(
                    question_id=q.id,
                    question=q_res,
                    order=i + 1,
                    section_id=section.id
                ))
            
            sections_data[section.section_name] = test_questions
            total_q += len(test_questions)

        if new_answers:
            # Bulk add and commit once
            db.add_all(new_answers)
            db.commit()

        return GeneratedTest(
            test_id=str(attempt_id),
            blueprint_id=blueprint_id,
            candidate_id=candidate_id,
            sections=sections_data,
            total_questions=total_q,
            generated_at=datetime.now(timezone.utc)
        )
