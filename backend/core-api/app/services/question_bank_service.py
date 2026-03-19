"""
Question Bank service for managing question pools and categories.
"""

from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, func
from fastapi import HTTPException, status, UploadFile
from uuid import UUID
import uuid
import json
import pandas as pd
from io import BytesIO

from app.db.models.assessment import QuestionBank, Question, CodingTestCase
from app.db.models.user import User
from app.schemas.assessment import (
    QuestionBankCreate, QuestionBankResponse,
    QuestionBankListResponse, QuestionBankStats,
    QuestionBankUpdate, QuestionInBankCreate, QuestionInBankResponse
)


class QuestionBankService:
    """Service class for question bank operations."""

    @staticmethod
    def create_question_bank(
        bank_data: QuestionBankCreate,
        current_user: User,
        db: Session
    ) -> QuestionBankResponse:
        """Create a new question bank."""
        # Check if bank with same name exists for this user
        existing = db.query(QuestionBank).filter(
            and_(
                QuestionBank.name == bank_data.name,
                QuestionBank.created_by == current_user.id
            )
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Question bank with this name already exists"
            )

        bank = QuestionBank(
            name=bank_data.name,
            description=bank_data.description,
            category=bank_data.category,
            subject=bank_data.subject,
            difficulty_level=bank_data.difficulty_level,
            tags=bank_data.tags or [],
            is_public=bank_data.is_public,
            is_active=bank_data.is_active,
            created_by=current_user.id
        )

        db.add(bank)
        db.commit()
        db.refresh(bank)
        
        return QuestionBankResponse(
            id=bank.id,
            name=bank.name,
            description=bank.description,
            category=bank.category,
            subject=bank.subject,
            difficulty_level=bank.difficulty_level,
            tags=bank.tags or [],
            is_public=bank.is_public,
            is_active=bank.is_active,
            question_count=0,
            created_by=bank.created_by,
            created_at=bank.created_at,
            updated_at=bank.updated_at
        )

    @staticmethod
    def get_question_banks(
        current_user: User,
        db: Session,
        page: int = 1,
        per_page: int = 20,
        category: Optional[str] = None,
        search: Optional[str] = None,
        include_public: bool = True
    ) -> Dict[str, Any]:
        """Get question banks for the current user."""
        query = db.query(QuestionBank)

        # Filter by ownership or public banks
        if include_public:
            query = query.filter(
                or_(
                    QuestionBank.created_by == current_user.id,
                    QuestionBank.is_public == True
                )
            )
        else:
            query = query.filter(QuestionBank.created_by == current_user.id)

        # Apply filters
        if category:
            query = query.filter(QuestionBank.category == category)

        if search:
            query = query.filter(
                or_(
                    QuestionBank.name.ilike(f"%{search}%"),
                    QuestionBank.description.ilike(f"%{search}%"),
                    QuestionBank.subject.ilike(f"%{search}%")
                )
            )

        # Only active banks
        query = query.filter(QuestionBank.is_active == True)

        # Get total count
        total = query.count()

        # Apply pagination
        banks = query.offset((page - 1) * per_page).limit(per_page).all()

        bank_responses = []
        for bank in banks:
            bank_responses.append(QuestionBankResponse(
                id=bank.id,
                name=bank.name,
                description=bank.description,
                category=bank.category,
                subject=bank.subject,
                difficulty_level=bank.difficulty_level,
                tags=bank.tags or [],
                is_public=bank.is_public,
                is_active=bank.is_active,
                question_count=len(bank.questions),
                created_by=bank.created_by,
                created_at=bank.created_at,
                updated_at=bank.updated_at
            ))

        return {
            "banks": bank_responses,
            "total": total,
            "page": page,
            "per_page": per_page
        }

    @staticmethod
    def get_question_bank(
        bank_id: str,
        current_user: User,
        db: Session
    ) -> QuestionBankResponse:
        """Get a specific question bank."""
        try:
            bank_uuid = uuid.UUID(bank_id)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid bank ID format"
            )

        bank = db.query(QuestionBank).filter(QuestionBank.id == bank_uuid).first()
        if not bank:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Question bank not found"
            )

        # Check permissions
        if bank.created_by != current_user.id and not bank.is_public:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

        return QuestionBankResponse(
            id=bank.id,
            name=bank.name,
            description=bank.description,
            category=bank.category,
            subject=bank.subject,
            difficulty_level=bank.difficulty_level,
            tags=bank.tags or [],
            is_public=bank.is_public,
            is_active=bank.is_active,
            question_count=len(bank.questions),
            created_by=bank.created_by,
            created_at=bank.created_at,
            updated_at=bank.updated_at
        )

    @staticmethod
    def update_question_bank(
        bank_id: str,
        bank_data: QuestionBankUpdate,
        current_user: User,
        db: Session
    ) -> QuestionBankResponse:
        """Update a question bank."""
        try:
            bank_uuid = uuid.UUID(bank_id)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid bank ID format"
            )

        bank = db.query(QuestionBank).filter(QuestionBank.id == bank_uuid).first()
        if not bank:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Question bank not found"
            )

        # Check permissions
        if bank.created_by != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

        # Update fields
        update_data = bank_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(bank, field, value)

        db.commit()
        db.refresh(bank)

        return QuestionBankResponse(
            id=bank.id,
            name=bank.name,
            description=bank.description,
            category=bank.category,
            subject=bank.subject,
            difficulty_level=bank.difficulty_level,
            tags=bank.tags or [],
            is_public=bank.is_public,
            is_active=bank.is_active,
            question_count=len(bank.questions),
            created_by=bank.created_by,
            created_at=bank.created_at,
            updated_at=bank.updated_at
        )

    @staticmethod
    def delete_question_bank(
        bank_id: str,
        current_user: User,
        db: Session
    ) -> Dict[str, str]:
        """Delete a question bank."""
        try:
            bank_uuid = uuid.UUID(bank_id)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid bank ID format"
            )

        bank = db.query(QuestionBank).filter(QuestionBank.id == bank_uuid).first()
        if not bank:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Question bank not found"
            )

        # Check permissions
        if bank.created_by != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

        db.delete(bank)
        db.commit()

        return {"message": "Question bank deleted successfully"}

    @staticmethod
    def add_question_to_bank(
        bank_id: str,
        question_data: QuestionInBankCreate,
        current_user: User,
        db: Session
    ) -> QuestionInBankResponse:
        """Add a new question to a question bank."""
        try:
            bank_uuid = uuid.UUID(bank_id)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid bank ID format"
            )

        bank = db.query(QuestionBank).filter(QuestionBank.id == bank_uuid).first()
        if not bank:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Question bank not found"
            )

        # Check permissions
        if bank.created_by != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

        # Create the question
        question = Question(
            section_type=question_data.section_type,
            question_text=question_data.question_text,
            options=question_data.options,
            correct_answer=question_data.correct_answer,
            explanation=question_data.explanation,
            difficulty=question_data.difficulty,
            skills=question_data.skills or [],
            topics=question_data.topics or [],
            section_name=question_data.section_name,
            time_limit_seconds=question_data.time_limit_seconds,
            memory_limit_mb=question_data.memory_limit_mb,
            created_by=current_user.id,
            is_active=True
        )

        db.add(question)
        db.flush()

        # Add test cases if any
        if question_data.section_type == 'coding' and question_data.test_cases:
            for tc_data in question_data.test_cases:
                tc = CodingTestCase(
                    question_id=question.id,
                    input_data=tc_data.input_data,
                    expected_output=tc_data.expected_output,
                    is_hidden=tc_data.is_hidden,
                    time_limit_seconds=tc_data.time_limit_seconds
                )
                db.add(tc)

        # Add question to the bank
        bank.questions.append(question)
        db.commit()
        db.refresh(question)

        return QuestionInBankResponse(
            id=question.id,
            question_text=question.question_text,
            options=question.options,
            correct_answer=question.correct_answer,
            explanation=question.explanation,
            difficulty=question.difficulty,
            section_type=question.section_type,
            section_name=question.section_name,
            skills=question.skills or [],
            topics=question.topics or [],
            time_limit_seconds=question.time_limit_seconds,
            memory_limit_mb=question.memory_limit_mb,
            created_at=question.created_at,
            is_active=question.is_active
        )

    @staticmethod
    def get_bank_questions(
        bank_id: str,
        current_user: User,
        db: Session,
        page: int = 1,
        per_page: int = 20,
        difficulty: Optional[str] = None,
        search: Optional[str] = None
    ) -> Dict[str, Any]:
        """Get questions from a question bank."""
        try:
            bank_uuid = uuid.UUID(bank_id)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid bank ID format"
            )

        bank = db.query(QuestionBank).filter(QuestionBank.id == bank_uuid).first()
        if not bank:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Question bank not found"
            )

        # Check permissions
        if bank.created_by != current_user.id and not bank.is_public:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

        # Build query for questions in this bank
        query = db.query(Question).join(
            QuestionBank.questions
        ).filter(
            QuestionBank.id == bank_uuid
        )

        # Apply filters
        if difficulty:
            query = query.filter(Question.difficulty == difficulty)

        if search:
            query = query.filter(Question.question_text.ilike(f"%{search}%"))

        # Only active questions
        query = query.filter(Question.is_active == True)

        # Get total count
        total = query.count()

        # Apply pagination
        questions = query.offset((page - 1) * per_page).limit(per_page).all()

        question_responses = []
        for question in questions:
            question_responses.append(QuestionInBankResponse(
                id=question.id,
                question_text=question.question_text,
                options=question.options,
                correct_answer=question.correct_answer,
                explanation=question.explanation,
                difficulty=question.difficulty,
                section_type=question.section_type,
                section_name=question.section_name,
                skills=question.skills or [],
                topics=question.topics or [],
                time_limit_seconds=question.time_limit_seconds,
                memory_limit_mb=question.memory_limit_mb,
                created_at=question.created_at,
                is_active=question.is_active
            ))

        return {
            "questions": question_responses,
            "total": total,
            "page": page,
            "per_page": per_page
        }

    @staticmethod
    def get_question_bank_stats(current_user: User, db: Session) -> Dict[str, Any]:
        """Get question bank statistics for a user."""
        # Total banks for user
        total_banks = db.query(QuestionBank).filter(
            QuestionBank.created_by == current_user.id,
            QuestionBank.is_active == True
        ).count()

        # Total questions in user's banks
        total_questions = db.query(Question).join(
            QuestionBank.questions
        ).filter(
            QuestionBank.created_by == current_user.id,
            QuestionBank.is_active == True,
            Question.is_active == True
        ).count()

        # Public and private banks
        public_banks = db.query(QuestionBank).filter(
            QuestionBank.created_by == current_user.id,
            QuestionBank.is_active == True,
            QuestionBank.is_public == True
        ).count()

        private_banks = total_banks - public_banks

        # Banks by category
        banks_by_category = {}
        category_results = db.query(
            QuestionBank.category,
            func.count(QuestionBank.id)
        ).filter(
            QuestionBank.created_by == current_user.id,
            QuestionBank.is_active == True
        ).group_by(QuestionBank.category).all()

        for category, count in category_results:
            banks_by_category[category] = count

        # Questions by difficulty
        questions_by_difficulty = {}
        difficulty_results = db.query(
            Question.difficulty,
            func.count(Question.id)
        ).join(
            QuestionBank.questions
        ).filter(
            QuestionBank.created_by == current_user.id,
            QuestionBank.is_active == True,
            Question.is_active == True
        ).group_by(Question.difficulty).all()

        for difficulty, count in difficulty_results:
            questions_by_difficulty[difficulty] = count

        # Recent banks
        recent_banks_query = db.query(QuestionBank).filter(
            QuestionBank.created_by == current_user.id,
            QuestionBank.is_active == True
        ).order_by(QuestionBank.created_at.desc()).limit(5)

        recent_banks = []
        for bank in recent_banks_query:
            recent_banks.append(QuestionBankResponse(
                id=bank.id,
                name=bank.name,
                description=bank.description,
                category=bank.category,
                subject=bank.subject,
                difficulty_level=bank.difficulty_level,
                tags=bank.tags or [],
                is_public=bank.is_public,
                is_active=bank.is_active,
                question_count=len(bank.questions),
                created_by=bank.created_by,
                created_at=bank.created_at,
                updated_at=bank.updated_at
            ))

        return {
            "totalBanks": total_banks,
            "totalQuestions": total_questions,
            "publicBanks": public_banks,
            "privateBanks": private_banks,
            "banksByCategory": banks_by_category,
            "questionsByDifficulty": questions_by_difficulty,
            "recentBanks": recent_banks
        }

    @staticmethod
    def remove_question_from_bank(
        bank_id: str,
        question_id: str,
        current_user: User,
        db: Session
    ) -> Dict[str, str]:
        """Remove a question from a question bank."""
        try:
            bank_uuid = uuid.UUID(bank_id)
            question_uuid = uuid.UUID(question_id)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid bank ID or question ID format"
            )

        bank = db.query(QuestionBank).filter(QuestionBank.id == bank_uuid).first()
        if not bank:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Question bank not found"
            )

        # Check permissions
        if bank.created_by != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied"
            )

        # Find the question in the bank
        question = db.query(Question).filter(Question.id == question_uuid).first()
        if not question:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Question not found"
            )

        # Check if question is in the bank
        if question not in bank.questions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Question is not in this bank"
            )

        # Remove question from bank
        bank.questions.remove(question)
        db.commit()

        return {"message": "Question removed from bank successfully"}
