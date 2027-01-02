from pydantic import BaseModel, EmailStr, Field, HttpUrl
from typing import Literal



class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    role: Literal["student", "teacher"] = "student"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    name: str
    email: EmailStr
    role: str


# -------------------------------
# PSYCHOMETRIC ASSESSMENT MODELS
# -------------------------------

PsychometricDimension = Literal[
    "logical_reasoning",
    "numerical_ability",
    "verbal_reasoning",
    "abstract_reasoning",
    "problem_solving"
]

QuestionDifficulty = Literal[
    "easy",
    "medium",
    "hard"
]


class PsychometricQuestionCreate(BaseModel):
    question: str = Field(min_length=5, max_length=1000)
    dimension: PsychometricDimension
    difficulty: QuestionDifficulty
    options: list[str] = Field(min_length=2, max_length=6)
    correct_option_index: int = Field(ge=0, le=5)
    explanation: str = Field(min_length=1, max_length=1000)


class PsychometricQuestionPublic(BaseModel):
    id: str
    question: str
    dimension: PsychometricDimension
    difficulty: QuestionDifficulty
    options: list[str]


# -------------------------------
# PSYCHOMETRIC ASSESSMENT ATTEMPT
# -------------------------------

class PsychometricAttemptCreate(BaseModel):
    duration_minutes: int = Field(default=60, ge=1, le=120)


# -------------------------------
# GOOGLE AUTHENTICATION MODEL
# -------------------------------

class GoogleAuthRequest(BaseModel):
    credential: str
    role: Literal["student", "teacher", "admin"] = "student"

# -------------------------------
# PSYCHOMETRIC ANSWER SUBMISSION
# -------------------------------

class PsychometricAnswer(BaseModel):
    question_id: str
    selected_option_index: int = Field(ge=0, le=3)


class PsychometricAnswerSubmission(BaseModel):
    attempt_id: str
    answers: list[PsychometricAnswer]


# -------------------------------
# SUBJECT & TOPIC MANAGEMENT MODELS
# -------------------------------

SubjectDifficulty = Literal["beginner", "intermediate", "advanced"]
MaterialType = Literal["article", "video", "notes", "practice"]


class SubjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    code: str = Field(min_length=2, max_length=20)
    description: str = Field(default="", max_length=1000)
    difficulty: SubjectDifficulty = "beginner"


class TopicCreate(BaseModel):
    subject_id: str
    title: str = Field(min_length=2, max_length=150)
    description: str = Field(default="", max_length=1000)
    order: int = Field(default=1, ge=1, le=500)
    weightage: int | None = Field(default=None, ge=0, le=100)
    sessions: int | None = Field(default=None, ge=0, le=200)
    prerequisite_topic_ids: list[str] = Field(default_factory=list)


class LearningMaterialCreate(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    url: HttpUrl
    type: MaterialType = "article"


# -------------------------------
# BKT & TOPIC QUIZ MODELS
# -------------------------------

class TopicQuestionCreate(BaseModel):
    topic_id: str
    question: str = Field(min_length=5, max_length=1000)
    difficulty: QuestionDifficulty = "medium"
    options: list[str] = Field(min_length=2, max_length=6)
    correct_option_index: int = Field(ge=0, le=5)
    explanation: str = Field(default="", max_length=1000)


QuizType = Literal["pre_test", "practice", "post_test"]
UserStatus = Literal["approved", "pending", "suspended"]


class TopicQuizAnswer(BaseModel):
    question_id: str
    selected_option_index: int = Field(ge=0, le=5)
    time_spent_seconds: float | None = Field(default=None, ge=0, le=3600)


class TopicQuizSubmission(BaseModel):
    answers: list[TopicQuizAnswer] = Field(min_length=1)
    quiz_type: QuizType = "practice"


class UserStatusUpdate(BaseModel):
    status: UserStatus
