from typing import Dict, List, Any, Optional, Tuple
from datetime import datetime, timezone
import math
from app.db.models.assessment import AssessmentAttempt, AttemptAnswer, BlueprintSection, Question

class ScoringService:
    """Advanced scoring and evaluation engine for assessments."""

    @staticmethod
    def calculate_mcq_score(answer_data: Dict[str, Any], question: Question, assessment_config: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Calculate score for MCQ questions."""
        user_answer = answer_data.get('answer')
        correct_answer = question.correct_answer.get('answer')

        is_correct = user_answer == correct_answer
        base_score = 100.0 if is_correct else 0.0

        # Apply negative marking if configured globally or at question level
        negative_marking_ratio = 0.0
        if assessment_config and assessment_config.get('negative_marking'):
            negative_marking_ratio = float(assessment_config.get('negative_marking_ratio', 0.0))
        elif question.correct_answer and question.correct_answer.get('negative_marking'):
            negative_marking_ratio = float(question.correct_answer.get('negative_marking', 0.0))
        
        if not is_correct and negative_marking_ratio > 0:
            # Negative marking is usually a ratio of the marks (e.g. 0.25 of 100)
            base_score = -(negative_marking_ratio * 100.0)

        return {
            'is_correct': is_correct,
            'score': base_score,
            'max_score': 100.0,
            'user_answer': user_answer,
            'correct_answer': correct_answer,
            'scoring_method': 'exact_match',
            'negative_marking_applied': not is_correct and negative_marking_ratio > 0
        }

    @staticmethod
    def calculate_coding_score(
        answer_data: Dict[str, Any],
        question: Question,
        execution_result: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Calculate score for coding questions."""
        max_score = 100.0

        if not execution_result:
            return {
                'is_correct': False,
                'score': 0.0,
                'max_score': max_score,
                'scoring_method': 'test_case_execution',
                'test_results': [],
                'error': 'No execution results available'
            }

        total_tests = execution_result.get('total_tests', 0)
        passed_tests = execution_result.get('passed_tests', 0)
        test_details = execution_result.get('test_results', [])

        if total_tests == 0:
            return {
                'is_correct': False,
                'score': 0.0,
                'max_score': max_score,
                'scoring_method': 'test_case_execution',
                'error': 'No test cases available'
            }

        base_score = (passed_tests / total_tests) * max_score
        
        # Partial scoring logic
        if passed_tests > 0:
            base_score = max(base_score, 10.0)

        # Efficiency bonuses
        efficiency_bonus = 0.0
        avg_time = execution_result.get('average_execution_time', 0)
        if 0 < avg_time < 0.1: efficiency_bonus += 5.0
        elif 0 < avg_time < 0.5: efficiency_bonus += 2.0

        final_score = min(base_score + efficiency_bonus, max_score)

        return {
            'is_correct': passed_tests == total_tests,
            'score': final_score,
            'max_score': max_score,
            'base_score': base_score,
            'efficiency_bonus': efficiency_bonus,
            'scoring_method': 'test_case_execution',
            'test_results': test_details,
            'total_tests': total_tests,
            'passed_tests': passed_tests,
            'pass_percentage': (passed_tests / total_tests) * 100
        }

    @staticmethod
    def calculate_attempt_score(attempt: AssessmentAttempt) -> Dict[str, Any]:
        """Calculate the overall score for an assessment attempt."""
        answers = attempt.answers
        assessment = attempt.assessment
        
        # Prepare assessment config for negative marking etc.
        assessment_config = {
            'negative_marking': assessment.negative_marking,
            'negative_marking_ratio': assessment.negative_marking_ratio,
            'shuffle_questions': assessment.shuffle_questions,
            'shuffle_options': assessment.shuffle_options
        } if assessment else None

        section_scores = {}
        
        # Group answers by section
        answers_by_section = {}
        for answer in answers:
            section_id = str(answer.section_id)
            if section_id not in answers_by_section:
                answers_by_section[section_id] = []
            answers_by_section[section_id].append(answer)

        total_earned_weighted_score = 0.0
        total_weightage = 0.0

        for section_id, section_answers in answers_by_section.items():
            section = section_answers[0].section if section_answers else None
            if not section: continue

            section_earned_score = 0.0
            section_max_score = len(section_answers) * 100.0
            section_correct_count = 0
            section_attempted_count = 0

            for answer in section_answers:
                q_score_data = ScoringService._calculate_question_score(answer, assessment_config)
                section_earned_score += q_score_data['score']
                if q_score_data['is_correct']:
                    section_correct_count += 1
                
                # Check if attempted (has an answer)
                if answer.answer_data and answer.answer_data.get('answer'):
                    section_attempted_count += 1

            section_percentage = (section_earned_score / section_max_score * 100) if section_max_score > 0 else 0
            section_passed = section_percentage >= (section.cutoff_percentage or 0)

            section_scores[section.section_name] = {
                'earned_score': section_earned_score,
                'max_score': section_max_score,
                'percentage': round(section_percentage, 2),
                'passed': section_passed,
                'weightage': float(section.weightage),
                'correct_count': section_correct_count,
                'attempted_count': section_attempted_count,
                'total_questions': len(section_answers)
            }

            if section_passed:
                weight = float(section.weightage) / 100.0
                total_earned_weighted_score += (section_percentage * weight)
                total_weightage += weight

        final_percentage = (total_earned_weighted_score / total_weightage) if total_weightage > 0 else 0

        return {
            'final_percentage': round(final_percentage, 2),
            'section_scores': section_scores,
            'scored_at': datetime.now(timezone.utc).isoformat(),
            'total_questions': len(answers)
        }

    @staticmethod
    def _calculate_question_score(answer: AttemptAnswer, assessment_config: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Calculate score for a single question answer."""
        question = answer.question
        if not question:
            return {'is_correct': False, 'score': 0.0, 'max_score': 100.0}

        if question.section_type in ['aptitude', 'quantitative', 'technical_mcq']:
            return ScoringService.calculate_mcq_score(answer.answer_data or {}, question, assessment_config)
        elif question.section_type == 'coding':
            return ScoringService.calculate_coding_score(
                answer.answer_data or {},
                question,
                answer.code_execution_result
            )
        
        return {'is_correct': False, 'score': 0.0, 'max_score': 100.0}
