from pydantic import BaseModel, validator, Field
from typing import List, Optional, Dict, Any
from uuid import UUID
from datetime import datetime

class CodingTestCaseBase(BaseModel):
    input_data: str
    expected_output: str
    is_hidden: bool = False
    time_limit_seconds: int = 5

class CodingTestCaseCreate(CodingTestCaseBase):
    pass

class QuestionBase(BaseModel):
    section_type: str  # 'aptitude', 'quantitative', 'technical_mcq', 'coding'
    question_text: str
    options: Optional[Dict[str, str]] = None  # For MCQ questions
    correct_answer: Dict[str, Any]  # For MCQ: {"answer": "A"}, For coding: sample answer
    explanation: Optional[str] = None
    difficulty: str  # 'easy', 'medium', 'hard'
    skills: List[str]
    topics: List[str]
    time_limit_seconds: Optional[int] = None  # For coding questions
    memory_limit_mb: Optional[int] = None  # For coding questions
    test_cases: Optional[List[CodingTestCaseCreate]] = []
    code_templates: Optional[Dict[str, str]] = None  # Per-language code templates for coding

    @validator('section_type')
    def validate_section_type(cls, v):
        valid_types = ['aptitude', 'quantitative', 'technical_mcq', 'coding', 'english', 'technical', 'mixed']
        if v not in valid_types:
            raise ValueError(f'section_type must be one of {valid_types}')
        return v

    @validator('difficulty')
    def validate_difficulty(cls, v):
        valid_difficulties = ['easy', 'medium', 'hard']
        if v not in valid_difficulties:
            raise ValueError(f'difficulty must be one of {valid_difficulties}')
        return v

class QuestionCreate(QuestionBase):
    pass

class QuestionUpdate(BaseModel):
    question_text: Optional[str] = None
    options: Optional[Dict[str, str]] = None
    correct_answer: Optional[Dict[str, Any]] = None
    explanation: Optional[str] = None
    difficulty: Optional[str] = None
    skills: Optional[List[str]] = None
    topics: Optional[List[str]] = None
    time_limit_seconds: Optional[int] = None
    memory_limit_mb: Optional[int] = None
    test_cases: Optional[List[CodingTestCaseCreate]] = None
    code_templates: Optional[Dict[str, str]] = None
    is_active: Optional[bool] = None

class QuestionResponse(QuestionBase):
    id: UUID
    created_by: Optional[int] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class TestQuestionResponse(QuestionResponse):
    marks: int
    negative_marks: int

    class Config:
        from_attributes = True

class CodingTestCaseResponse(CodingTestCaseBase):
    id: UUID
    question_id: UUID
    created_at: datetime

    class Config:
        from_attributes = True

class QuestionWithTestCasesResponse(QuestionResponse):
    test_cases: List[CodingTestCaseResponse] = []

class QuestionPoolStats(BaseModel):
    total_questions: int
    questions_by_type: Dict[str, int]
    questions_by_difficulty: Dict[str, int]
    questions_by_skill: Dict[str, int]

class TestGenerationRequest(BaseModel):
    blueprint_id: UUID
    candidate_id: int
    assessment_id: Optional[UUID] = None
    include_hidden_test_cases: bool = False

class QuestionInAssessmentResponse(QuestionResponse):
    question_order: int = 0
    marks: float = 1.0
    negative_marks: float = 0.0

    class Config:
        from_attributes = True

class QuestionInAssessmentCreate(BaseModel):
    question_id: Optional[UUID] = None
    question_data: Optional[QuestionCreate] = None
    question_order: int = 0
    marks: float = 1.0
    negative_marks: float = 0.0

class TestQuestion(BaseModel):
    question_id: UUID
    question: QuestionWithTestCasesResponse
    order: int
    section_id: Optional[UUID] = None

class GeneratedTest(BaseModel):
    test_id: str
    blueprint_id: UUID
    candidate_id: int
    sections: Dict[str, List[TestQuestion]]  # section_name -> questions
    total_questions: int
    generated_at: datetime

class QuestionSearchFilters(BaseModel):
    section_type: Optional[str] = None
    difficulty: Optional[str] = None
    skills: Optional[List[str]] = None
    topics: Optional[List[str]] = None
    is_active: Optional[bool] = True

class McqUploadResponse(BaseModel):
    total_rows: int
    created: int
    failed: int
    errors: List[Dict[str, Any]]
    question_ids: List[str]

class McqEvaluateResult(BaseModel):
    attempt_id: UUID
    student_id: int
    raw_score: float
    section_wise_score: Dict[str, Any]
    final_percentage: float
    total_correct: int
    total_wrong: int
    total_attempted: int
    total_questions: int = 0 # Total questions in the test
    negative_marking_applied: float
    is_reviewed: bool = False # New field to indicate if company has reviewed

class McqSubmitResponsesRequest(BaseModel):
    attempt_id: UUID
    responses: Dict[str, str]  # question_id -> "A"|"B"|"C"|"D"

class SessionStatusResponse(BaseModel):
    attempt_id: str
    assessment_id: str
    status: str
    test_start_time: Optional[datetime]
    test_end_time: Optional[datetime]
    is_submitted: bool
    duration_minutes: int
    remaining_seconds: Optional[int]
    expired: bool

class IntegrityLogRequest(BaseModel):
    events: List[Dict[str, Any]]

class AssessmentCreate(BaseModel):
    blueprint_id: Optional[UUID] = None
    title: str
    description: Optional[str] = None
    start_time: datetime
    end_time: datetime
    max_attempts: int = 1
    instructions: Optional[str] = None
    config: Optional[Dict[str, Any]] = None
    
    # Mock test options
    category: Optional[str] = None
    subject: Optional[str] = None
    exam_type: Optional[str] = None
    organization: Optional[str] = None
    total_marks: Optional[float] = 0.0
    passing_marks: Optional[float] = 0.0
    negative_marking: bool = False
    negative_marking_ratio: float = 0.0
    shuffle_questions: bool = True
    shuffle_options: bool = True
    show_result_immediately: bool = True
    allow_review: bool = True
    requires_approval: bool = False
    is_public: bool = False
    tags: Optional[List[str]] = []

class AssessmentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    max_attempts: Optional[int] = None
    instructions: Optional[str] = None
    is_active: Optional[bool] = None
    
    # Mock test options
    category: Optional[str] = None
    subject: Optional[str] = None
    exam_type: Optional[str] = None
    organization: Optional[str] = None
    total_marks: Optional[float] = None
    passing_marks: Optional[float] = None
    negative_marking: Optional[bool] = None
    negative_marking_ratio: Optional[float] = None
    shuffle_questions: Optional[bool] = None
    shuffle_options: Optional[bool] = None
    show_result_immediately: Optional[bool] = None
    allow_review: Optional[bool] = None
    requires_approval: Optional[bool] = None
    is_public: Optional[bool] = None
    tags: Optional[List[str]] = None

class AssessmentListItem(BaseModel):
    id: UUID
    title: str
    description: Optional[str]
    start_time: datetime
    end_time: datetime
    blueprint_name: str
    duration_minutes: int
    is_active: bool
    
    # New summary fields
    category: Optional[str] = None
    question_count: Optional[int] = 0
    total_attempts: Optional[int] = 0

    class Config:
        from_attributes = True

class CreateAttemptResponse(BaseModel):
    attempt_id: UUID
    assessment_id: UUID
    status: str = "in_progress"

class AttemptListItem(BaseModel):
    id: UUID
    assessment_id: UUID
    attempt_number: int
    status: str
    is_submitted: bool
    created_at: datetime

class BlueprintSectionCreate(BaseModel):
    section_name: str
    section_type: str
    question_bank_id: Optional[UUID] = None
    weightage: float
    duration_minutes: int
    question_count: int
    cutoff_percentage: Optional[float] = 0.0
    difficulty_distribution: Optional[Dict[str, int]] = {"easy": 30, "medium": 50, "hard": 20}
    skills_required: Optional[List[str]] = []

class BlueprintSectionOut(BaseModel):
    id: UUID
    section_name: str
    section_type: str
    question_bank_id: Optional[UUID] = None
    weightage: float
    duration_minutes: int
    question_count: int
    cutoff_percentage: Optional[float] = 0.0
    difficulty_distribution: Optional[Dict[str, int]] = {"easy": 30, "medium": 50, "hard": 20}
    skills_required: Optional[List[str]] = []

    class Config:
        from_attributes = True

class TestBlueprintCreate(BaseModel):
    name: str
    role_name: str
    description: Optional[str] = None
    total_duration_minutes: int
    sections: List[BlueprintSectionCreate]

class TestBlueprintOut(BaseModel):
    id: UUID
    name: str
    role_name: str
    description: Optional[str] = None
    total_duration_minutes: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

# --- Question Bank Schemas ---

class QuestionBankCreate(BaseModel):
    """Schema for creating a new question bank."""
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    category: str = Field(..., min_length=1, max_length=100)
    subject: Optional[str] = None
    difficulty_level: Optional[str] = None
    tags: Optional[List[str]] = []
    is_public: bool = False
    is_active: bool = True

class QuestionBankResponse(BaseModel):
    """Schema for question bank response."""
    id: UUID
    name: str
    description: Optional[str] = None
    category: str
    subject: Optional[str] = None
    difficulty_level: Optional[str] = None
    tags: List[str] = []
    is_public: bool
    is_active: bool
    question_count: int
    created_by: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class QuestionBankListResponse(BaseModel):
    """Schema for listing question banks."""
    banks: List[QuestionBankResponse]
    total: int
    page: int
    per_page: int

class QuestionBankUpdate(BaseModel):
    """Schema for updating a question bank."""
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    subject: Optional[str] = None
    difficulty_level: Optional[str] = None
    tags: Optional[List[str]] = None
    is_public: Optional[bool] = None
    is_active: Optional[bool] = None

class QuestionInBankResponse(BaseModel):
    """Schema for question in bank response."""
    id: UUID
    question_text: str
    options: Optional[Dict[str, str]]
    correct_answer: Dict[str, Any]
    explanation: Optional[str]
    difficulty: str
    section_type: str
    section_name: Optional[str]
    skills: List[str]
    topics: List[str]
    time_limit_seconds: Optional[int]
    memory_limit_mb: Optional[int]
    code_templates: Optional[Dict[str, str]] = None
    created_at: datetime
    is_active: bool

    class Config:
        from_attributes = True

class QuestionInAssessmentResponse(QuestionInBankResponse):
    """Schema for question assigned directly to an assessment."""
    question_order: int = 0
    marks: float = 1.0
    negative_marks: float = 0.0

class QuestionInAssessmentCreate(BaseModel):
    """Schema for adding an existing question to an assessment or creating a new one."""
    question_id: Optional[UUID] = None  # If providing existing question
    question_data: Optional[QuestionCreate] = None  # If creating new
    question_order: int = 0
    marks: float = 1.0
    negative_marks: float = 0.0

class QuestionBankQuestionsResponse(BaseModel):
    """Schema for listing questions in a bank."""
    questions: List[QuestionInBankResponse]
    total: int
    page: int
    per_page: int

class QuestionBankUploadResponse(BaseModel):
    """Schema for question bank upload response."""
    success: bool
    message: str
    bank_id: Optional[str] = None
    bank_name: Optional[str] = None
    questions_imported: int = 0
    questions_skipped: int = 0
    errors: List[str] = []

class QuestionBankUploadRequest(BaseModel):
    """Schema for question bank upload request."""
    bank_name: str
    description: Optional[str] = None
    category: str
    subject: Optional[str] = None
    difficulty_level: Optional[str] = None
    tags: List[str] = []
    is_public: bool = False
    overwrite_existing: bool = False

# --- Code Execution Schemas ---

class CodeExecutionRequest(BaseModel):
    """Schema for direct code execution request."""
    code: str
    language: str
    input_data: Optional[str] = ""

class CodeTestRunRequest(BaseModel):
    """Schema for running test cases against code."""
    code: str
    language: str
    test_cases: List[Dict[str, str]]  # List of {"input": "...", "expected": "..."}

class CodeExecutionResponse(BaseModel):
    """Schema for code execution response."""
    success: bool
    output: str
    error: str
    execution_time: float
    memory_used: int
    exit_code: int

class TestCaseResultResponse(BaseModel):
    """Schema for single test case result."""
    passed: bool
    input: str
    expected: str
    actual: str
    execution_time: float
    memory_used: int

class CodeTestRunResponse(BaseModel):
    """Schema for multiple test case results."""
    success: bool
    total_tests: int
    passed_tests: int
    test_results: List[TestCaseResultResponse]

class CodingTestCaseCreate(BaseModel):
    input_data: str
    expected_output: str
    is_hidden: bool = False
    time_limit_seconds: int = 5

class QuestionInBankCreate(BaseModel):
    """Schema for adding a question to a bank."""
    question_text: str = Field(..., min_length=1)
    options: Optional[Dict[str, str]] = None
    correct_answer: Dict[str, Any]
    explanation: Optional[str] = None
    difficulty: str
    section_type: str = Field(default="technical_mcq")
    section_name: Optional[str] = None
    skills: Optional[List[str]] = []
    topics: Optional[List[str]] = []
    
    # Coding specific
    time_limit_seconds: Optional[int] = 30
    memory_limit_mb: Optional[int] = 256
    test_cases: Optional[List[CodingTestCaseCreate]] = []

class QuestionBankStats(BaseModel):
    """Schema for question bank statistics."""
    totalBanks: int
    totalQuestions: int
    publicBanks: int
    privateBanks: int
    banksByCategory: Dict[str, int]
    questionsByDifficulty: Dict[str, int]
    recentBanks: List[QuestionBankResponse]
