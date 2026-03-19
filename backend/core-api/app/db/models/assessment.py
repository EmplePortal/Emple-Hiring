from sqlalchemy import Column, String, Integer, Boolean, DateTime, ForeignKey, DECIMAL, Text, func, CheckConstraint, Table
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import JSON
import uuid
from datetime import datetime
from app.db.session import Base

# Association table for many-to-many relationship between question banks and questions
question_bank_questions = Table(
    'question_bank_questions',
    Base.metadata,
    Column('question_bank_id', UUID(as_uuid=True), ForeignKey('question_banks.id'), primary_key=True),
    Column('question_id', UUID(as_uuid=True), ForeignKey('questions.id'), primary_key=True),
    Column('added_at', DateTime(timezone=True), server_default=func.now())
)

# Association table for direct assignment of questions to assessments (Mock Test style)
assessment_questions = Table(
    'assessment_questions',
    Base.metadata,
    Column('assessment_id', UUID(as_uuid=True), ForeignKey('assessments.id'), primary_key=True),
    Column('question_id', UUID(as_uuid=True), ForeignKey('questions.id'), primary_key=True),
    Column('question_order', Integer, default=0),
    Column('marks', DECIMAL(5, 2), default=1.0),
    Column('negative_marks', DECIMAL(5, 2), default=0.0),
    Column('added_at', DateTime(timezone=True), server_default=func.now())
)

class QuestionBank(Base):
    """Question Bank model for organizing questions into categories and pools."""
    __tablename__ = "question_banks"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text)
    category = Column(String(100), nullable=False, index=True)  # e.g., "Mathematics", "Programming"
    subject = Column(String(100), index=True)  # e.g., "Algebra", "Python"
    difficulty_level = Column(String(20), index=True)  # "easy", "medium", "hard", "mixed"
    tags = Column(JSON, default=list)  # Array of tags for better organization
    is_public = Column(Boolean, default=False)  # Whether other admins can use this bank
    is_active = Column(Boolean, default=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    creator = relationship("User", backref="question_banks")
    questions = relationship("Question", secondary=question_bank_questions, backref="question_banks")

    @property
    def question_count(self):
        return len(self.questions)

class TestBlueprint(Base):
    __tablename__ = "test_blueprints"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    role_name = Column(String(255), nullable=False)  # e.g., "Software Development Engineer"
    description = Column(Text)
    total_duration_minutes = Column(Integer, nullable=False)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    creator = relationship("User", backref="created_blueprints")
    sections = relationship("BlueprintSection", backref="blueprint", cascade="all, delete-orphan")
    assessments = relationship("Assessment", backref="blueprint", cascade="all, delete-orphan")

class BlueprintSection(Base):
    __tablename__ = "blueprint_sections"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    blueprint_id = Column(UUID(as_uuid=True), ForeignKey("test_blueprints.id"), nullable=False)
    question_bank_id = Column(UUID(as_uuid=True), ForeignKey("question_banks.id"), nullable=True)
    section_name = Column(String(255), nullable=False)
    section_type = Column(String(50), nullable=False)  # 'aptitude', 'quantitative', 'technical_mcq', 'coding'
    weightage = Column(DECIMAL(5, 2), nullable=False)
    duration_minutes = Column(Integer, nullable=False)
    question_count = Column(Integer, nullable=False)
    cutoff_percentage = Column(DECIMAL(5, 2))
    difficulty_distribution = Column(JSON)  # e.g., {"easy": 30, "medium": 50, "hard": 20}
    skills_required = Column(JSON)  # Array of required skills
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    questions = relationship("Question", backref="blueprint_section", cascade="all, delete-orphan")
    question_bank = relationship("QuestionBank")

class Question(Base):
    __tablename__ = "questions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    blueprint_section_id = Column(UUID(as_uuid=True), ForeignKey("blueprint_sections.id"), nullable=True)
    section_type = Column(String(50), nullable=False, index=True)  # 'aptitude', 'quantitative', 'technical_mcq', 'coding'
    question_text = Column(Text, nullable=False)
    options = Column(JSON)  # For MCQ questions: {"A": "option1", "B": "option2", ...}
    code_templates = Column(JSON)  # For coding questions: {"python": "...", "java": "...", ...}
    correct_answer = Column(JSON, nullable=False)  # For MCQ: {"answer": "A"}, For coding: test cases
    explanation = Column(Text)
    difficulty = Column(String(20), nullable=False, index=True)  # 'easy', 'medium', 'hard'
    skills = Column(JSON, index=True)  # Array of skills this question tests
    topics = Column(JSON, index=True)  # Array of topics covered
    section_name = Column(String(255))  # Optional; from Excel import (e.g. "Aptitude")
    time_limit_seconds = Column(Integer)  # For coding questions
    memory_limit_mb = Column(Integer)  # For coding questions
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    creator = relationship("User", backref="created_questions")
    test_cases = relationship("CodingTestCase", backref="question", cascade="all, delete-orphan")
    answers = relationship("AttemptAnswer", backref="question")

class CodingTestCase(Base):
    __tablename__ = "coding_test_cases"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    question_id = Column(UUID(as_uuid=True), ForeignKey("questions.id"), nullable=False)
    input_data = Column(Text)
    expected_output = Column(Text)
    is_hidden = Column(Boolean, default=False)  # Hidden test cases for evaluation
    time_limit_seconds = Column(Integer, default=5)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    blueprint_id = Column(UUID(as_uuid=True), ForeignKey("test_blueprints.id"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    start_time = Column(DateTime(timezone=True), nullable=False)
    end_time = Column(DateTime(timezone=True), nullable=False)
    max_attempts = Column(Integer, default=1)
    instructions = Column(Text)
    config = Column(JSON)  # e.g. {"negative_marking": 0.25} for MCQ
    
    # New fields from Mock Test integration
    category = Column(String(100), index=True)
    subject = Column(String(100), index=True)
    exam_type = Column(String(100), index=True)
    organization = Column(String(255), index=True)
    
    total_marks = Column(DECIMAL(7, 2))
    passing_marks = Column(DECIMAL(7, 2))
    negative_marking = Column(Boolean, default=False)
    negative_marking_ratio = Column(DECIMAL(5, 2), default=0.0)
    
    shuffle_questions = Column(Boolean, default=True)
    shuffle_options = Column(Boolean, default=True)
    show_result_immediately = Column(Boolean, default=True)
    allow_review = Column(Boolean, default=True)
    requires_approval = Column(Boolean, default=False)
    tags = Column(JSON, default=list)
    
    is_public = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    creator = relationship("User", backref="created_assessments")
    attempts = relationship("AssessmentAttempt", backref="assessment", cascade="all, delete-orphan")
    direct_questions = relationship("Question", secondary=assessment_questions, backref="direct_assessments")

class AssessmentAttempt(Base):
    __tablename__ = "assessment_attempts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    assessment_id = Column(UUID(as_uuid=True), ForeignKey("assessments.id"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False, index=True)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=True, index=True)
    attempt_number = Column(Integer, nullable=False, default=1)
    start_time = Column(DateTime(timezone=True))
    end_time = Column(DateTime(timezone=True))
    status = Column(String(50), default='not_started')  # 'not_started', 'in_progress', 'completed', 'expired', 'terminated'
    current_section_id = Column(UUID(as_uuid=True), ForeignKey("blueprint_sections.id"))
    total_score = Column(DECIMAL(7, 2))
    section_scores = Column(JSON)  # Scores per section
    is_submitted = Column(Boolean, default=False)
    ip_address = Column(String(45))  # IPv4/IPv6 address
    user_agent = Column(Text)
    suspicious_activities = Column(JSON)  # Log of suspicious behaviors
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    __table_args__ = (
        CheckConstraint("status IN ('not_started', 'in_progress', 'completed', 'expired', 'terminated')"),
    )

    # Relationships
    student = relationship("Student", backref="assessment_attempts")
    current_section = relationship("BlueprintSection")
    answers = relationship("AttemptAnswer", backref="attempt", cascade="all, delete-orphan")
    result = relationship("AssessmentResult", backref="attempt", uselist=False, cascade="all, delete-orphan")

class AttemptAnswer(Base):
    __tablename__ = "attempt_answers"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    attempt_id = Column(UUID(as_uuid=True), ForeignKey("assessment_attempts.id"), nullable=False, index=True)
    question_id = Column(UUID(as_uuid=True), ForeignKey("questions.id"), nullable=False, index=True)
    section_id = Column(UUID(as_uuid=True), ForeignKey("blueprint_sections.id"), nullable=False)
    answer_data = Column(JSON)  # MCQ answer or coding solution
    is_correct = Column(Boolean)
    score = Column(DECIMAL(5, 2))
    time_taken_seconds = Column(Integer)
    
    # Review features from Mock Test integration
    is_marked_for_review = Column(Boolean, default=False)
    is_visited = Column(Boolean, default=False)
    
    code_execution_result = Column(JSON)  # For coding questions: test results, execution time, etc.
    feedback = Column(Text)  # Admin feedback for technical/descriptive answers
    submitted_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    section = relationship("BlueprintSection")

class AssessmentResult(Base):
    __tablename__ = "assessment_results"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    attempt_id = Column(UUID(as_uuid=True), ForeignKey("assessment_attempts.id"), nullable=False, unique=True)
    total_score = Column(DECIMAL(7, 2), nullable=False)
    percentage = Column(DECIMAL(5, 2), nullable=False)
    percentile_rank = Column(DECIMAL(5, 2))
    section_breakdown = Column(JSON)  # Detailed section-wise performance
    skill_breakdown = Column(JSON)  # Performance by skills
    topic_breakdown = Column(JSON)  # Performance by topics
    coding_metrics = Column(JSON)  # Code execution metrics
    recommendations = Column(Text)  # AI-generated recommendations
    computed_at = Column(DateTime(timezone=True), server_default=func.now())
