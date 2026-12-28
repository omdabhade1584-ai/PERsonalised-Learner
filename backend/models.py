from pydantic import BaseModel, EmailStr, Field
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