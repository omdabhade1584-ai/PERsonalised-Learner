from database import student_learning_collection
from fastapi import FastAPI, HTTPException, Depends
from auth import require_roles
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timezone
from models import UserLogin
from auth import verify_password, create_access_token

from database import users_collection
from models import UserRegister
from auth import hash_password

from database import psychometric_questions_collection
from models import PsychometricQuestionCreate
from bson import ObjectId

app = FastAPI(title="Personalised Learner API")

# Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Personalised Learner API is running"
    }


@app.post("/register")
def register_user(user: UserRegister):

    # Check whether email already exists
    existing_user = users_collection.find_one({
        "email": user.email
    })

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    # Hash password
    hashed_password = hash_password(user.password)

    # Create user document
    new_user = {
        "name": user.name,
        "email": user.email,
        "password": hashed_password,
        "role": user.role,
        "created_at": datetime.now(timezone.utc)
    }

    # Insert into MongoDB
    result = users_collection.insert_one(new_user)

    return {
        "message": "Registration successful",
        "user_id": str(result.inserted_id),
        "name": user.name,
        "email": user.email,
        "role": user.role
    }

@app.post("/login")
def login_user(user: UserLogin):

    # Find user by email
    existing_user = users_collection.find_one({
        "email": user.email
    })

    if not existing_user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Verify password
    if not verify_password(
        user.password,
        existing_user["password"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Generate JWT token
    access_token = create_access_token(
        existing_user["email"],
        existing_user["role"]
    )

    return {
        "message": "Login successful",
        "access_token": access_token,
        "token_type": "bearer",
        "name": existing_user["name"],
        "email": existing_user["email"],
        "role": existing_user["role"]
    }

# Student Dashboard
@app.get("/student/dashboard")
def student_dashboard(
    user: dict = Depends(require_roles("student"))
):
    return {
        "message": "Welcome to Student Dashboard",
        "user": user
    }


# Teacher Dashboard

@app.get("/teacher/dashboard")
def teacher_dashboard(
    user: dict = Depends(require_roles("teacher"))
):
    # Get all registered students
    students_data = list(
        users_collection.find(
            {"role": "student"},
            {"_id": 0, "name": 1, "email": 1}
        )
    )

    # Get all student learning records
    learning_records = list(
        student_learning_collection.find({}, {"_id": 0})
    )

    # Create a lookup using student email
    learning_by_email = {}

    for record in learning_records:
        learning_by_email[record["student_email"]] = record

    # Prepare student performance details
    student_list = []
    total_progress = 0
    students_with_data = 0
    all_subjects = set()

    for student in students_data:
        email = student["email"]
        learning = learning_by_email.get(email)

        progress = 0

        if learning:
            progress = learning.get("overall_progress", 0)
            students_with_data += 1
            total_progress += progress

            for subject in learning.get("subjects", []):
                all_subjects.add(subject["name"])

        status = "Active" if progress >= 60 else "Needs Attention"

        student_list.append({
            "name": student.get("name", "Student"),
            "email": email,
            "progress": progress,
            "status": status
        })

    # Calculate average progress
    average_progress = (
        round(total_progress / students_with_data)
        if students_with_data > 0 else 0
    )

    return {
        "message": "Teacher Dashboard Data",
        "teacher": user,
        "total_students": len(students_data),
        "total_subjects": len(all_subjects),
        "average_progress": average_progress,
        "pending_reviews": 0,
        "students": student_list
    }



# Admin Dashboard
@app.get("/admin/dashboard")
def admin_dashboard(
    user: dict = Depends(require_roles())
):
    return {
        "message": "Welcome to Admin Dashboard",
        "user": user
    }

# Student Learning Data
@app.get("/student/learning-data")
def get_student_learning_data(
    user: dict = Depends(require_roles("student"))
):
    student_data = student_learning_collection.find_one(
        {"student_email": user["email"]},
        {"_id": 0}
    )

    if not student_data:
        raise HTTPException(
            status_code=404,
            detail="Learning data not found"
        )

    return student_data


# ----------------------------------
# PSYCHOMETRIC QUESTION MANAGEMENT
# ----------------------------------

@app.post("/psychometric/questions")
def create_psychometric_question(
    question: PsychometricQuestionCreate,
    user: dict = Depends(require_roles("teacher"))
):
    # Validate that the correct answer index exists
    if question.correct_option_index >= len(question.options):
        raise HTTPException(
            status_code=400,
            detail="Correct option index is invalid"
        )

    # Prepare question document
    question_data = {
        "question": question.question,
        "dimension": question.dimension,
        "difficulty": question.difficulty,
        "options": question.options,
        "correct_option_index": question.correct_option_index,
        "explanation": question.explanation,
        "created_by": user["email"],
        "created_at": datetime.now(timezone.utc),
        "is_active": True
    }

    # Save question in MongoDB
    result = psychometric_questions_collection.insert_one(
        question_data
    )

    return {
        "message": "Psychometric question created successfully",
        "question_id": str(result.inserted_id),
        "dimension": question.dimension,
        "difficulty": question.difficulty
    }


# ----------------------------------
# GET PSYCHOMETRIC QUESTIONS
# ----------------------------------

@app.get("/psychometric/questions")
def get_psychometric_questions(
    dimension: str | None = None,
    user: dict = Depends(require_roles("student"))
):
    query = {"is_active": True}

    if dimension:
        allowed_dimensions = [
            "logical_reasoning",
            "numerical_ability",
            "verbal_reasoning",
            "abstract_reasoning",
            "problem_solving"
        ]

        if dimension not in allowed_dimensions:
            raise HTTPException(
                status_code=400,
                detail="Invalid psychometric dimension"
            )

        query["dimension"] = dimension

    questions = list(
        psychometric_questions_collection.find(
            query,
            {
                "_id": 1,
                "question": 1,
                "dimension": 1,
                "difficulty": 1,
                "options": 1
            }
        )
    )

    return [
        {
            "id": str(question["_id"]),
            "question": question["question"],
            "dimension": question["dimension"],
            "difficulty": question["difficulty"],
            "options": question["options"]
        }
        for question in questions
    ]
