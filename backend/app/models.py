"""
DAY 1/2 — Pydantic schemas
---------------------------
These define the shape of data going in/out of the API. FastAPI uses
them to validate requests automatically and to generate the OpenAPI
docs at /docs.
"""

from pydantic import BaseModel, EmailStr, Field, StrictInt, field_validator, model_validator
from typing import Optional, List, Literal
from datetime import datetime, timezone
from app.catalog import canonical_language


# ---------- Users ----------
class UserRegister(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr = Field(max_length=254)
    password: str = Field(min_length=12, max_length=1024)
    native_language: str = Field(min_length=1, max_length=100)
    target_language: str = Field(min_length=1, max_length=100)

    @field_validator('name', 'native_language', 'target_language')
    @classmethod
    def nonblank(cls, value):
        if not value.strip():
            raise ValueError('Must not be blank')
        return value.strip()

    @field_validator('native_language', 'target_language')
    @classmethod
    def catalog_language(cls, value):
        return canonical_language(value)


class LanguageUpdate(BaseModel):
    native_language: Optional[str] = Field(default=None, min_length=1, max_length=100)
    target_language: Optional[str] = Field(default=None, min_length=1, max_length=100)

    @field_validator('native_language', 'target_language')
    @classmethod
    def catalog_language(cls, value):
        if value is None:
            raise ValueError('Language cannot be null')
        return canonical_language(value)

    @model_validator(mode='after')
    def at_least_one(self):
        if not self.model_fields_set:
            raise ValueError('Select at least one language to update')
        return self


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=1024)


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    native_language: str
    target_language: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------- Lessons ----------
class VocabularyEntry(BaseModel):
    term: str
    meaning: str
    transliteration: str = ""
    example: str = ""
    example_translation: str = ""


class LessonExample(BaseModel):
    text: str
    translation: str
    note: str = ""


class PracticeExercise(BaseModel):
    id: str
    prompt: str
    hint: str = ""


class PracticeSubmission(BaseModel):
    exercise_id: str = Field(pattern=r'^[a-z0-9-]{1,60}$')
    answer: str = Field(min_length=1, max_length=500)


class LessonOut(BaseModel):
    id: str
    title: str
    language: str
    level: str  # beginner / intermediate / advanced
    content: str
    vocabulary: List[str] = []
    language_code: Optional[str] = None
    instruction_language: str = "English"
    objectives: List[str] = Field(default_factory=list)
    explanation: str = ""
    vocabulary_details: List[VocabularyEntry] = Field(default_factory=list)
    examples: List[LessonExample] = Field(default_factory=list)
    exercises: List[PracticeExercise] = Field(default_factory=list)


# ---------- Quiz ----------
class QuizQuestion(BaseModel):
    question: str
    options: List[str]


class QuizOut(BaseModel):
    id: str
    lesson_id: str
    questions: List[QuizQuestion]
    language: Optional[str] = None
    level: Optional[str] = None
    title: str = "Knowledge check"
    attempt_policy: dict = Field(default_factory=dict)


class QuizSubmission(BaseModel):
    quiz_id: str
    submission_id: str = Field(pattern=r'^[a-f0-9]{32}$')
    answers: List[StrictInt] = Field(max_length=1000)


class AnswerReview(BaseModel):
    question: str
    selected_answer: str
    correct_answer: str
    correct_index: int
    is_correct: bool
    explanation: str


class QuizResult(BaseModel):
    score: int
    total: int
    passed: bool
    percentage: float
    review: List[AnswerReview] = Field(default_factory=list)


# ---------- Chat / AI ----------
class AIText(BaseModel):
    @field_validator('text', 'message', check_fields=False)
    @classmethod
    def nonblank_text(cls, value):
        if not value.strip():
            raise ValueError('Write some text before submitting')
        return value.strip()


class ChatTurn(AIText):
    role: Literal['user', 'assistant']
    text: str = Field(min_length=1, max_length=1000)


class ChatMessage(AIText):
    message: str = Field(min_length=1, max_length=4000)
    level: Literal['beginner', 'intermediate', 'advanced'] = 'beginner'
    history: List[ChatTurn] = Field(default_factory=list, max_length=6)
    conversation_id: Optional[str] = None


class ChatReply(BaseModel):
    reply: str
    history_saved: bool = True
    conversation_id: Optional[str] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class TranslateRequest(AIText):
    text: str = Field(min_length=1, max_length=4000)
    target_language: str = Field(min_length=1, max_length=100)
    source_language: str = Field(default='auto', min_length=1, max_length=100)

    @field_validator('target_language')
    @classmethod
    def target(cls, value):
        return canonical_language(value)

    @field_validator('source_language')
    @classmethod
    def source(cls, value):
        return 'auto' if value == 'auto' else canonical_language(value)


class GrammarCheckRequest(AIText):
    text: str = Field(min_length=1, max_length=4000)
    language: Optional[str] = Field(default=None, min_length=1, max_length=100)
    level: Literal['beginner', 'intermediate', 'advanced'] = 'beginner'

    @field_validator('language')
    @classmethod
    def language_selection(cls, value):
        return canonical_language(value) if value else None


class GrammarFeedback(BaseModel):
    corrected_text: str = Field(min_length=1, max_length=8000)
    explanation: str = Field(min_length=1, max_length=4000)

    @field_validator('corrected_text', 'explanation')
    @classmethod
    def nonblank(cls, value):
        if not value.strip():
            raise ValueError('Empty AI response')
        return value.strip()


# ---------- Progress ----------
class ProgressOut(BaseModel):
    lessons_completed: int
    quizzes_taken: int
    average_score: float
    percentage_quizzes_taken: int = 0
    legacy_quizzes_taken: int = 0
    completed_lesson_ids: List[str] = Field(default_factory=list)
    scoped_lessons_completed: int = 0
    scoped_lessons_total: int = 0
    level_progress: List[dict] = Field(default_factory=list)
