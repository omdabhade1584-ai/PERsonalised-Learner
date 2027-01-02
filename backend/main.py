import os

from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware

from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

from bson import ObjectId

from auth import (
    require_roles,
    verify_password,
    create_access_token,
    hash_password
)

from database import (
    users_collection,
    student_learning_collection,
    psychometric_questions_collection
)

from models import (
    UserLogin,
    UserRegister,
    GoogleAuthRequest,
    PsychometricQuestionCreate
)
from database import psychometric_attempts_collection
from models import PsychometricAttemptCreate
import random
from database import psychometric_results_collection
from models import PsychometricAnswerSubmission
from database import subjects_collection, topics_collection
from models import SubjectCreate, TopicCreate, LearningMaterialCreate
from database import topic_questions_collection, student_mastery_collection
from models import TopicQuestionCreate, TopicQuizSubmission
from bkt import (
    DEFAULT_P_GUESS,
    DEFAULT_P_KNOW,
    DEFAULT_P_LEARN,
    DEFAULT_P_SLIP,
    classify_mastery,
    update_bkt,
)
from database import interactions_collection
from models import UserStatusUpdate
from adaptive import (
    build_knowledge_graph,
    build_targeted_feedback,
    compute_hybrid_recommendations,
    select_target_difficulty,
)
import csv
import io
from fastapi.responses import StreamingResponse

load_dotenv()

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()

app = FastAPI(title="Personalised Learner API")

# Allow React frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ],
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
    stored_password = existing_user.get("password")
    if not stored_password:
        raise HTTPException(
            status_code=400,
            detail="This account uses Google Sign-In. Please click Continue with Google."
        )

    if not verify_password(
        user.password,
        stored_password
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


@app.post("/auth/google")
def google_auth(payload: GoogleAuthRequest):
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=503,
            detail="Google Sign-In is not configured on the server yet. Set GOOGLE_CLIENT_ID in backend/.env."
        )

    try:
        idinfo = id_token.verify_oauth2_token(
            payload.credential,
            google_requests.Request(),
            GOOGLE_CLIENT_ID
        )
    except ValueError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired Google credential"
        )

    email = idinfo.get("email")
    email_verified = idinfo.get("email_verified", False)

    if not email or not email_verified:
        raise HTTPException(
            status_code=400,
            detail="Google account email is not verified"
        )

    existing_user = users_collection.find_one({"email": email})

    if existing_user:
        user_role = existing_user["role"]
        user_name = existing_user.get("name", email.split("@")[0])
    else:
        if payload.role == "admin":
            raise HTTPException(
                status_code=403,
                detail="Admin accounts cannot be created via Google Sign-In"
            )

        user_role = payload.role
        user_name = idinfo.get("name") or email.split("@")[0]

        users_collection.insert_one({
            "name": user_name,
            "email": email,
            "password": None,
            "role": user_role,
            "auth_provider": "google",
            "created_at": datetime.now(timezone.utc)
        })

    access_token = create_access_token(email, user_role)

    return {
        "message": "Google login successful",
        "access_token": access_token,
        "token_type": "bearer",
        "name": user_name,
        "email": email,
        "role": user_role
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
    # Fetch registered users without passwords
    users = list(
        users_collection.find(
            {},
            {
                "_id": 0,
                "name": 1,
                "email": 1,
                "role": 1,
                "status": 1
            }
        )
    )

    # Count accounts by role
    total_users = len(users)

    total_students = sum(
        1 for u in users if u.get("role") == "student"
    )

    total_teachers = sum(
        1 for u in users if u.get("role") == "teacher"
    )

    return {
        "message": "Admin Dashboard Data",
        "admin": user,
        "total_users": total_users,
        "total_students": total_students,
        "total_teachers": total_teachers,
        "total_subjects": subjects_collection.count_documents({"is_active": True}),
        "total_topics": topics_collection.count_documents({"is_active": True}),
        "total_topic_questions": topic_questions_collection.count_documents({"is_active": True}),
        "total_psychometric_attempts": psychometric_results_collection.count_documents({}),
        "total_interactions": interactions_collection.count_documents({}),
        "users": [
            {
                "name": u.get("name", "User"),
                "email": u.get("email", ""),
                "role": u.get("role", "student"),
                "status": u.get("status", "approved")
            }
            for u in users
        ]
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


# ----------------------------------
# START PSYCHOMETRIC ASSESSMENT
# ----------------------------------

@app.post("/psychometric/assessment/start", status_code=201)
def start_psychometric_assessment(
    attempt: PsychometricAttemptCreate,
    user: dict = Depends(require_roles("student"))
):
    # Fetch all active questions
    questions = list(
        psychometric_questions_collection.find(
            {"is_active": True}
        )
    )

    if not questions:
        raise HTTPException(
            status_code=400,
            detail="No active psychometric questions available"
        )

    # Shuffle questions for this attempt
    random.shuffle(questions)

    # Set assessment timing
    started_at = datetime.now(timezone.utc)
    expires_at = started_at + timedelta(
        minutes=attempt.duration_minutes
    )

    # Store question IDs and attempt details
    attempt_data = {
        "student_email": user["email"],
        "question_ids": [
            question["_id"] for question in questions
        ],
        "responses": [],
        "total_questions": len(questions),
        "duration_minutes": attempt.duration_minutes,
        "started_at": started_at,
        "expires_at": expires_at,
        "submitted_at": None,
        "status": "in_progress"
    }

    # Save attempt in MongoDB
    result = psychometric_attempts_collection.insert_one(
        attempt_data
    )

    # Prepare questions without answer keys
    public_questions = [
        {
            "id": str(question["_id"]),
            "question": question["question"],
            "dimension": question["dimension"],
            "difficulty": question["difficulty"],
            "options": question["options"]
        }
        for question in questions
    ]

    return {
        "message": "Assessment started successfully",
        "attempt_id": str(result.inserted_id),
        "total_questions": len(public_questions),
        "duration_minutes": attempt.duration_minutes,
        "started_at": started_at,
        "expires_at": expires_at,
        "questions": public_questions
    }


# ----------------------------------
# SUBMIT PSYCHOMETRIC ASSESSMENT
# ----------------------------------

@app.post("/psychometric/assessment/submit")
def submit_psychometric_assessment(
    submission: PsychometricAnswerSubmission,
    user: dict = Depends(require_roles("student"))
):
    # 1. Validate attempt ID
    if not ObjectId.is_valid(submission.attempt_id):
        raise HTTPException(status_code=400, detail="Invalid attempt ID")

    attempt_id = ObjectId(submission.attempt_id)

    # 2. Find the student's attempt
    attempt = psychometric_attempts_collection.find_one({
        "_id": attempt_id,
        "student_email": user["email"]
    })

    if not attempt:
        raise HTTPException(status_code=404, detail="Assessment attempt not found")

    if attempt["status"] != "in_progress":
        raise HTTPException(status_code=400, detail="Assessment already submitted or expired")

    # 3. Check expiry
    now = datetime.now(timezone.utc)
    expires_at = attempt["expires_at"]

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if now > expires_at:
        psychometric_attempts_collection.update_one(
            {"_id": attempt_id},
            {"$set": {"status": "expired"}}
        )
        raise HTTPException(status_code=400, detail="Assessment time has expired")

    # 4. Validate submitted answers
    submitted_ids = []

    for answer in submission.answers:
        if not ObjectId.is_valid(answer.question_id):
            raise HTTPException(status_code=400, detail="Invalid question ID")

        question_id = ObjectId(answer.question_id)

        if question_id not in attempt["question_ids"]:
            raise HTTPException(
                status_code=400,
                detail="Question does not belong to this assessment"
            )

        if question_id in submitted_ids:
            raise HTTPException(
                status_code=400,
                detail="Duplicate answers are not allowed"
            )

        submitted_ids.append(question_id)

    # 5. Fetch assessment questions
    questions = list(
        psychometric_questions_collection.find({
            "_id": {"$in": attempt["question_ids"]}
        })
    )

    question_map = {
        question["_id"]: question
        for question in questions
    }

    # 6. Calculate scores
    correct = 0
    incorrect = 0
    unanswered = 0

    dimension_scores = {}

    saved_responses = []

    for question_id in attempt["question_ids"]:
        question = question_map.get(question_id)

        if not question:
            raise HTTPException(
                status_code=500,
                detail="An assessment question is missing"
            )

        dimension = question["dimension"]

        if dimension not in dimension_scores:
            dimension_scores[dimension] = {
                "correct": 0,
                "incorrect": 0,
                "unanswered": 0,
                "total": 0
            }

        dimension_scores[dimension]["total"] += 1

        submitted_answer = next(
            (
                answer for answer in submission.answers
                if ObjectId(answer.question_id) == question_id
            ),
            None
        )

        if submitted_answer is None:
            unanswered += 1
            dimension_scores[dimension]["unanswered"] += 1
            continue

        is_correct = (
            submitted_answer.selected_option_index
            == question["correct_option_index"]
        )

        if is_correct:
            correct += 1
            dimension_scores[dimension]["correct"] += 1
        else:
            incorrect += 1
            dimension_scores[dimension]["incorrect"] += 1

        saved_responses.append({
            "question_id": question_id,
            "selected_option_index": submitted_answer.selected_option_index,
            "is_correct": is_correct
        })

    # 7. Calculate percentages
    total_questions = attempt["total_questions"]

    percentage = round(
        (correct / total_questions) * 100, 2
    )

    for dimension, scores in dimension_scores.items():
        scores["percentage"] = round(
            (scores["correct"] / scores["total"]) * 100, 2
        )

    # 8. Save attempt status and responses
    psychometric_attempts_collection.update_one(
        {"_id": attempt_id, "status": "in_progress"},
        {
            "$set": {
                "responses": saved_responses,
                "status": "completed",
                "submitted_at": now
            }
        }
    )

    # 9. Save assessment result
    result_data = {
        "attempt_id": attempt_id,
        "student_email": user["email"],
        "total_questions": total_questions,
        "answered": correct + incorrect,
        "correct": correct,
        "incorrect": incorrect,
        "unanswered": unanswered,
        "percentage": percentage,
        "dimension_scores": dimension_scores,
        "created_at": now
    }

    psychometric_results_collection.insert_one(result_data)

    # 10. Return result summary
    return {
        "message": "Assessment submitted successfully",
        "total_questions": total_questions,
        "answered": correct + incorrect,
        "correct": correct,
        "incorrect": incorrect,
        "unanswered": unanswered,
        "percentage": percentage,
        "dimension_scores": dimension_scores
    }

# ----------------------------------
# GET PSYCHOMETRIC ASSESSMENT RESULT
# ----------------------------------

@app.get("/psychometric/assessment/result/{attempt_id}")
def get_psychometric_result(
    attempt_id: str,
    user: dict = Depends(require_roles("student"))
):
    # Validate attempt ID
    if not ObjectId.is_valid(attempt_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid attempt ID"
        )

    attempt_object_id = ObjectId(attempt_id)

    # Verify that this attempt belongs to the logged-in student
    attempt = psychometric_attempts_collection.find_one({
        "_id": attempt_object_id,
        "student_email": user["email"]
    })

    if not attempt:
        raise HTTPException(
            status_code=404,
            detail="Assessment attempt not found"
        )

    # Find saved result
    result = psychometric_results_collection.find_one({
        "attempt_id": attempt_object_id,
        "student_email": user["email"]
    })

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Assessment result not found. Submit the assessment first."
        )

    return {
        "message": "Assessment result retrieved successfully",
        "attempt_id": attempt_id,
        "total_questions": result["total_questions"],
        "answered": result["answered"],
        "correct": result["correct"],
        "incorrect": result["incorrect"],
        "unanswered": result["unanswered"],
        "percentage": result["percentage"],
        "dimension_scores": result["dimension_scores"],
        "submitted_at": attempt.get("submitted_at")
    }


# ----------------------------------
# GET PSYCHOMETRIC ASSESSMENT HISTORY
# ----------------------------------

@app.get("/psychometric/assessment/history")
def get_psychometric_history(
    user: dict = Depends(require_roles("student"))
):
    results = list(
        psychometric_results_collection.find(
            {"student_email": user["email"]},
            {
                "_id": 0,
                "attempt_id": 1,
                "total_questions": 1,
                "answered": 1,
                "correct": 1,
                "incorrect": 1,
                "unanswered": 1,
                "percentage": 1,
                "created_at": 1
            }
        ).sort("created_at", -1)
    )

    history = [
        {
            "attempt_id": str(item["attempt_id"]),
            "total_questions": item.get("total_questions", 0),
            "answered": item.get("answered", 0),
            "correct": item.get("correct", 0),
            "incorrect": item.get("incorrect", 0),
            "unanswered": item.get("unanswered", 0),
            "percentage": item.get("percentage", 0),
            "submitted_at": item.get("created_at")
        }
        for item in results
    ]

    return {
        "message": "Assessment history retrieved successfully",
        "total_attempts": len(history),
        "history": history
    }



# ----------------------------------
# SUBJECT & TOPIC MANAGEMENT
# ----------------------------------

@app.post("/subjects", status_code=201)
def create_subject(
    subject: SubjectCreate,
    user: dict = Depends(require_roles("teacher"))
):
    code = subject.code.strip().upper()
    name = subject.name.strip()

    existing = subjects_collection.find_one({"code": code, "is_active": True})
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Subject with code '{code}' already exists"
        )

    subject_doc = {
        "name": name,
        "code": code,
        "description": subject.description.strip(),
        "difficulty": subject.difficulty,
        "created_by": user["email"],
        "created_at": datetime.now(timezone.utc),
        "is_active": True
    }

    result = subjects_collection.insert_one(subject_doc)

    return {
        "message": "Subject created successfully",
        "id": str(result.inserted_id),
        "name": name,
        "code": code,
        "description": subject_doc["description"],
        "difficulty": subject.difficulty
    }


@app.get("/subjects")
def list_subjects(
    user: dict = Depends(require_roles("student", "teacher"))
):
    subjects = list(
        subjects_collection.find({"is_active": True}).sort("created_at", 1)
    )

    topic_counts = {}
    for row in topics_collection.aggregate([
        {"$match": {"is_active": True}},
        {"$group": {"_id": "$subject_id", "count": {"$sum": 1}}}
    ]):
        topic_counts[row["_id"]] = row["count"]

    return {
        "total_subjects": len(subjects),
        "subjects": [
            {
                "id": str(subject["_id"]),
                "name": subject["name"],
                "code": subject["code"],
                "description": subject.get("description", ""),
                "difficulty": subject.get("difficulty", "beginner"),
                "topic_count": topic_counts.get(subject["_id"], 0),
                "created_by": subject.get("created_by", ""),
                "created_at": subject.get("created_at")
            }
            for subject in subjects
        ]
    }


@app.post("/topics", status_code=201)
def create_topic(
    topic: TopicCreate,
    user: dict = Depends(require_roles("teacher"))
):
    if not ObjectId.is_valid(topic.subject_id):
        raise HTTPException(status_code=400, detail="Invalid subject ID")

    subject_oid = ObjectId(topic.subject_id)
    subject = subjects_collection.find_one({"_id": subject_oid, "is_active": True})
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    prereq_oids = []
    seen_prereqs = set()
    for raw_id in topic.prerequisite_topic_ids:
        if not ObjectId.is_valid(raw_id):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid prerequisite topic ID: {raw_id}"
            )
        oid = ObjectId(raw_id)
        if oid in seen_prereqs:
            continue
        prereq_doc = topics_collection.find_one({
            "_id": oid,
            "subject_id": subject_oid,
            "is_active": True
        })
        if not prereq_doc:
            raise HTTPException(
                status_code=400,
                detail="Prerequisite topic must exist in the same subject"
            )
        seen_prereqs.add(oid)
        prereq_oids.append(oid)

    title = topic.title.strip()
    existing_topic = topics_collection.find_one({
        "subject_id": subject_oid,
        "title": title,
        "is_active": True
    })
    if existing_topic:
        raise HTTPException(
            status_code=400,
            detail=f"Topic '{title}' already exists in this subject"
        )

    topic_doc = {
        "subject_id": subject_oid,
        "title": title,
        "description": topic.description.strip(),
        "order": topic.order,
        "weightage": topic.weightage,
        "sessions": topic.sessions,
        "prerequisite_topic_ids": prereq_oids,
        "learning_materials": [],
        "created_by": user["email"],
        "created_at": datetime.now(timezone.utc),
        "is_active": True
    }

    result = topics_collection.insert_one(topic_doc)

    return {
        "message": "Topic created successfully",
        "id": str(result.inserted_id),
        "subject_id": topic.subject_id,
        "title": title,
        "order": topic.order,
        "weightage": topic.weightage,
        "sessions": topic.sessions,
        "prerequisite_topic_ids": [str(oid) for oid in prereq_oids]
    }


@app.get("/subjects/{subject_id}/topics")
def list_subject_topics(
    subject_id: str,
    user: dict = Depends(require_roles("student", "teacher"))
):
    if not ObjectId.is_valid(subject_id):
        raise HTTPException(status_code=400, detail="Invalid subject ID")

    subject_oid = ObjectId(subject_id)
    subject = subjects_collection.find_one({"_id": subject_oid, "is_active": True})
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    topics = list(
        topics_collection.find(
            {"subject_id": subject_oid, "is_active": True}
        ).sort([("order", 1), ("created_at", 1)])
    )

    title_by_id = {t["_id"]: t["title"] for t in topics}

    return {
        "subject": {
            "id": str(subject["_id"]),
            "name": subject["name"],
            "code": subject["code"],
            "description": subject.get("description", ""),
            "difficulty": subject.get("difficulty", "beginner")
        },
        "total_topics": len(topics),
        "topics": [
            {
                "id": str(t["_id"]),
                "subject_id": str(t["subject_id"]),
                "title": t["title"],
                "description": t.get("description", ""),
                "order": t.get("order", 1),
                "weightage": t.get("weightage"),
                "sessions": t.get("sessions"),
                "prerequisites": [
                    {
                        "id": str(pid),
                        "title": title_by_id.get(pid, "Prerequisite Topic")
                    }
                    for pid in t.get("prerequisite_topic_ids", [])
                    if pid in title_by_id
                ],
                "learning_materials": t.get("learning_materials", []),
                "created_at": t.get("created_at")
            }
            for t in topics
        ]
    }


@app.post("/topics/{topic_id}/materials", status_code=201)
def add_topic_material(
    topic_id: str,
    material: LearningMaterialCreate,
    user: dict = Depends(require_roles("teacher"))
):
    if not ObjectId.is_valid(topic_id):
        raise HTTPException(status_code=400, detail="Invalid topic ID")

    url = str(material.url)
    topic_oid = ObjectId(topic_id)
    topic = topics_collection.find_one({"_id": topic_oid, "is_active": True})
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    material_doc = {
        "title": material.title.strip(),
        "url": url,
        "type": material.type,
        "added_by": user["email"],
        "added_at": datetime.now(timezone.utc)
    }

    topics_collection.update_one(
        {"_id": topic_oid},
        {"$push": {"learning_materials": material_doc}}
    )

    return {
        "message": "Learning material added successfully",
        "topic_id": topic_id,
        "material": material_doc
    }



# ----------------------------------
# BAYESIAN KNOWLEDGE TRACING (BKT) & ADAPTIVE LEARNING
# ----------------------------------

@app.post("/topic-questions", status_code=201)
def create_topic_question(
    payload: TopicQuestionCreate,
    user: dict = Depends(require_roles("teacher"))
):
    if not ObjectId.is_valid(payload.topic_id):
        raise HTTPException(status_code=400, detail="Invalid topic ID")

    topic_oid = ObjectId(payload.topic_id)
    topic = topics_collection.find_one({"_id": topic_oid, "is_active": True})
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    if payload.correct_option_index >= len(payload.options):
        raise HTTPException(
            status_code=400,
            detail="Correct option index is out of range for the provided options"
        )

    doc = {
        "subject_id": topic["subject_id"],
        "topic_id": topic_oid,
        "question": payload.question.strip(),
        "difficulty": payload.difficulty,
        "options": [opt.strip() for opt in payload.options],
        "correct_option_index": payload.correct_option_index,
        "explanation": payload.explanation.strip(),
        "created_by": user["email"],
        "created_at": datetime.now(timezone.utc),
        "is_active": True
    }

    result = topic_questions_collection.insert_one(doc)

    return {
        "message": "Topic question created successfully",
        "id": str(result.inserted_id),
        "topic_id": payload.topic_id,
        "subject_id": str(topic["subject_id"]),
        "difficulty": payload.difficulty
    }


@app.get("/topics/{topic_id}/questions")
def get_topic_questions(
    topic_id: str,
    adaptive: bool = True,
    user: dict = Depends(require_roles("student", "teacher"))
):
    if not ObjectId.is_valid(topic_id):
        raise HTTPException(status_code=400, detail="Invalid topic ID")

    topic_oid = ObjectId(topic_id)
    topic = topics_collection.find_one({"_id": topic_oid, "is_active": True})
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    subject = subjects_collection.find_one({"_id": topic["subject_id"]})
    mastery = student_mastery_collection.find_one({
        "student_email": user["email"],
        "topic_id": topic_oid
    })
    attempts = int(mastery.get("attempts", 0)) if mastery else 0
    p_know = float(mastery.get("p_know", DEFAULT_P_KNOW)) if mastery else DEFAULT_P_KNOW
    target_difficulty = select_target_difficulty(p_know, attempts)

    questions = list(
        topic_questions_collection.find(
            {"topic_id": topic_oid, "is_active": True},
            {
                "_id": 1,
                "question": 1,
                "difficulty": 1,
                "options": 1
            }
        )
    )

    random.shuffle(questions)
    if adaptive:
        questions.sort(key=lambda q: 0 if q.get("difficulty") == target_difficulty else 1)

    return {
        "topic": {
            "id": str(topic["_id"]),
            "title": topic["title"],
            "description": topic.get("description", ""),
            "weightage": topic.get("weightage"),
            "subject_id": str(topic["subject_id"]),
            "subject_name": subject["name"] if subject else "",
            "subject_code": subject["code"] if subject else ""
        },
        "adaptive": {
            "enabled": adaptive,
            "current_p_know": round(p_know, 4),
            "target_difficulty": target_difficulty
        },
        "total_questions": len(questions),
        "questions": [
            {
                "id": str(q["_id"]),
                "question": q["question"],
                "difficulty": q.get("difficulty", "medium"),
                "options": q["options"]
            }
            for q in questions
        ]
    }


@app.post("/topics/{topic_id}/quiz/submit")
def submit_topic_quiz(
    topic_id: str,
    submission: TopicQuizSubmission,
    user: dict = Depends(require_roles("student"))
):
    if not ObjectId.is_valid(topic_id):
        raise HTTPException(status_code=400, detail="Invalid topic ID")

    topic_oid = ObjectId(topic_id)
    topic = topics_collection.find_one({"_id": topic_oid, "is_active": True})
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")

    # Validate answers & reject duplicates
    seen_qids = set()
    parsed_answers = []
    for ans in submission.answers:
        if not ObjectId.is_valid(ans.question_id):
            raise HTTPException(status_code=400, detail="Invalid question ID")
        q_oid = ObjectId(ans.question_id)
        if q_oid in seen_qids:
            raise HTTPException(status_code=400, detail="Duplicate question answers are not allowed")
        seen_qids.add(q_oid)
        parsed_answers.append((q_oid, ans.selected_option_index, ans.time_spent_seconds))

    question_docs = list(
        topic_questions_collection.find({
            "_id": {"$in": list(seen_qids)},
            "topic_id": topic_oid,
            "is_active": True
        })
    )
    q_map = {q["_id"]: q for q in question_docs}

    if len(q_map) != len(seen_qids):
        raise HTTPException(
            status_code=400,
            detail="One or more questions do not belong to this topic"
        )

    # Fetch existing BKT state for this student + topic
    existing_mastery = student_mastery_collection.find_one({
        "student_email": user["email"],
        "topic_id": topic_oid
    })

    previous_p_know = (
        float(existing_mastery["p_know"])
        if existing_mastery
        else DEFAULT_P_KNOW
    )
    p_learn = float(existing_mastery.get("p_learn", DEFAULT_P_LEARN)) if existing_mastery else DEFAULT_P_LEARN
    p_guess = float(existing_mastery.get("p_guess", DEFAULT_P_GUESS)) if existing_mastery else DEFAULT_P_GUESS
    p_slip = float(existing_mastery.get("p_slip", DEFAULT_P_SLIP)) if existing_mastery else DEFAULT_P_SLIP
    total_attempts = int(existing_mastery.get("attempts", 0)) if existing_mastery else 0
    total_correct = int(existing_mastery.get("correct", 0)) if existing_mastery else 0
    total_incorrect = int(existing_mastery.get("incorrect", 0)) if existing_mastery else 0

    current_p_know = previous_p_know
    quiz_correct = 0
    quiz_incorrect = 0
    review = []
    interaction_docs = []
    now = datetime.now(timezone.utc)

    for q_oid, selected_idx, time_spent in parsed_answers:
        q = q_map[q_oid]
        p_before = current_p_know
        difficulty = q.get("difficulty", "medium")
        is_correct = selected_idx == q["correct_option_index"]
        if is_correct:
            quiz_correct += 1
            total_correct += 1
        else:
            quiz_incorrect += 1
            total_incorrect += 1

        total_attempts += 1
        current_p_know = update_bkt(
            current_p_know,
            is_correct=is_correct,
            p_learn=p_learn,
            p_guess=p_guess,
            p_slip=p_slip
        )

        targeted_feedback = build_targeted_feedback(
            is_correct=is_correct,
            difficulty=difficulty,
            explanation=q.get("explanation", ""),
            topic_title=topic["title"]
        )

        interaction_docs.append({
            "student_email": user["email"],
            "subject_id": topic["subject_id"],
            "topic_id": topic_oid,
            "question_id": q_oid,
            "quiz_type": submission.quiz_type,
            "difficulty": difficulty,
            "selected_option_index": selected_idx,
            "is_correct": is_correct,
            "time_spent_seconds": time_spent if time_spent is not None else 0,
            "p_know_before": p_before,
            "p_know_after": current_p_know,
            "created_at": now
        })

        review.append({
            "question_id": str(q_oid),
            "question": q["question"],
            "difficulty": difficulty,
            "selected_option_index": selected_idx,
            "correct_option_index": q["correct_option_index"],
            "is_correct": is_correct,
            "explanation": q.get("explanation", ""),
            "feedback": targeted_feedback
        })

    if interaction_docs:
        interactions_collection.insert_many(interaction_docs)

    status = classify_mastery(current_p_know, total_attempts)
    next_difficulty = select_target_difficulty(current_p_know, total_attempts)

    student_mastery_collection.update_one(
        {
            "student_email": user["email"],
            "topic_id": topic_oid
        },
        {
            "$set": {
                "subject_id": topic["subject_id"],
                "p_know": current_p_know,
                "p_learn": p_learn,
                "p_guess": p_guess,
                "p_slip": p_slip,
                "attempts": total_attempts,
                "correct": total_correct,
                "incorrect": total_incorrect,
                "status": status,
                "last_practiced_at": now
            },
            "$setOnInsert": {
                "created_at": now
            }
        },
        upsert=True
    )

    quiz_total = quiz_correct + quiz_incorrect
    quiz_percentage = round((quiz_correct / quiz_total) * 100, 2) if quiz_total > 0 else 0

    return {
        "message": "Topic quiz evaluated and mastery updated using BKT",
        "topic_id": topic_id,
        "topic_title": topic["title"],
        "score": {
            "total": quiz_total,
            "correct": quiz_correct,
            "incorrect": quiz_incorrect,
            "percentage": quiz_percentage
        },
        "bkt": {
            "previous_p_know": round(previous_p_know, 4),
            "updated_p_know": current_p_know,
            "mastery_percentage": round(current_p_know * 100, 1),
            "status": status,
            "next_target_difficulty": next_difficulty,
            "quiz_type": submission.quiz_type,
            "p_learn": p_learn,
            "p_guess": p_guess,
            "p_slip": p_slip
        },
        "review": review
    }


@app.get("/student/mastery")
def get_student_mastery(
    user: dict = Depends(require_roles("student"))
):
    subjects = list(subjects_collection.find({"is_active": True}).sort("created_at", 1))
    topics = list(
        topics_collection.find({"is_active": True}).sort([("order", 1), ("created_at", 1)])
    )
    mastery_docs = list(
        student_mastery_collection.find({"student_email": user["email"]})
    )
    question_counts = {
        row["_id"]: row["count"]
        for row in topic_questions_collection.aggregate([
            {"$match": {"is_active": True}},
            {"$group": {"_id": "$topic_id", "count": {"$sum": 1}}}
        ])
    }

    mastery_by_topic = {m["topic_id"]: m for m in mastery_docs}
    subject_by_id = {s["_id"]: s for s in subjects}
    topic_by_id = {t["_id"]: t for t in topics}

    # Build subject-grouped mastery and counts
    topics_by_subject = {s["_id"]: [] for s in subjects}
    for t in topics:
        if t["subject_id"] in topics_by_subject:
            topics_by_subject[t["subject_id"]].append(t)

    mastered_count = 0
    developing_count = 0
    weak_count = 0
    not_started_count = 0

    subject_summaries = []
    recommendation_candidates = []

    for s in subjects:
        s_topics = topics_by_subject.get(s["_id"], [])
        s_mastery_sum = 0.0
        s_mastered = 0
        s_weak = 0
        formatted_topics = []

        for t in s_topics:
            m = mastery_by_topic.get(t["_id"])
            attempts = int(m.get("attempts", 0)) if m else 0
            p_know = float(m.get("p_know", DEFAULT_P_KNOW)) if m else DEFAULT_P_KNOW
            status = classify_mastery(p_know, attempts)

            if status == "mastered":
                mastered_count += 1
                s_mastered += 1
            elif status == "developing":
                developing_count += 1
            elif status == "weak":
                weak_count += 1
                s_weak += 1
            else:
                not_started_count += 1

            s_mastery_sum += p_know if attempts > 0 else 0.0

            prereq_ids = t.get("prerequisite_topic_ids", [])
            unmet_prereqs = []
            for pid in prereq_ids:
                pm = mastery_by_topic.get(pid)
                p_attempts = int(pm.get("attempts", 0)) if pm else 0
                p_val = float(pm.get("p_know", DEFAULT_P_KNOW)) if pm else DEFAULT_P_KNOW
                if classify_mastery(p_val, p_attempts) != "mastered" and pid in topic_by_id:
                    unmet_prereqs.append({
                        "id": str(pid),
                        "title": topic_by_id[pid]["title"]
                    })

            t_entry = {
                "id": str(t["_id"]),
                "title": t["title"],
                "order": t.get("order", 1),
                "weightage": t.get("weightage"),
                "sessions": t.get("sessions"),
                "question_count": question_counts.get(t["_id"], 0),
                "p_know": round(p_know, 4),
                "mastery_percentage": round(p_know * 100, 1) if attempts > 0 else 0,
                "attempts": attempts,
                "correct": int(m.get("correct", 0)) if m else 0,
                "incorrect": int(m.get("incorrect", 0)) if m else 0,
                "status": status,
                "last_practiced_at": m.get("last_practiced_at") if m else None,
                "unmet_prerequisites": unmet_prereqs,
                "learning_materials": t.get("learning_materials", [])
            }
            formatted_topics.append(t_entry)

            # Build adaptive recommendations
            weight = t.get("weightage") or 0
            if status == "weak":
                recommendation_candidates.append({
                    "priority": 1,
                    "sort_key": (1, p_know, -weight, t.get("order", 1)),
                    "reason": f"Weak mastery ({round(p_know * 100, 1)}%) — revise fundamentals and retake the quiz.",
                    "subject_id": str(s["_id"]),
                    "subject_name": s["name"],
                    "subject_code": s["code"],
                    "topic_id": str(t["_id"]),
                    "topic_title": t["title"],
                    "status": status,
                    "mastery_percentage": round(p_know * 100, 1),
                    "weightage": t.get("weightage"),
                    "learning_materials": t.get("learning_materials", [])[:2]
                })
            elif status == "developing":
                recommendation_candidates.append({
                    "priority": 2,
                    "sort_key": (2, p_know, -weight, t.get("order", 1)),
                    "reason": f"Developing mastery ({round(p_know * 100, 1)}%) — one more strong practice quiz can reach mastery.",
                    "subject_id": str(s["_id"]),
                    "subject_name": s["name"],
                    "subject_code": s["code"],
                    "topic_id": str(t["_id"]),
                    "topic_title": t["title"],
                    "status": status,
                    "mastery_percentage": round(p_know * 100, 1),
                    "weightage": t.get("weightage"),
                    "learning_materials": t.get("learning_materials", [])[:2]
                })
            elif status == "not_started" and len(unmet_prereqs) == 0:
                recommendation_candidates.append({
                    "priority": 3,
                    "sort_key": (3, t.get("order", 1), -weight, 0),
                    "reason": "Ready to start — all prerequisites satisfied.",
                    "subject_id": str(s["_id"]),
                    "subject_name": s["name"],
                    "subject_code": s["code"],
                    "topic_id": str(t["_id"]),
                    "topic_title": t["title"],
                    "status": status,
                    "mastery_percentage": 0,
                    "weightage": t.get("weightage"),
                    "learning_materials": t.get("learning_materials", [])[:2]
                })

        total_s_topics = len(s_topics)
        avg_subject_pct = (
            round((s_mastery_sum / total_s_topics) * 100, 1)
            if total_s_topics > 0 else 0
        )

        subject_summaries.append({
            "id": str(s["_id"]),
            "name": s["name"],
            "code": s["code"],
            "difficulty": s.get("difficulty", "beginner"),
            "total_topics": total_s_topics,
            "mastered_topics": s_mastered,
            "weak_topics": s_weak,
            "average_mastery_percentage": avg_subject_pct,
            "topics": formatted_topics
        })

    recommendation_candidates.sort(key=lambda r: r["sort_key"])
    recommendations = [
        {k: v for k, v in rec.items() if k != "sort_key"}
        for rec in recommendation_candidates[:6]
    ]

    total_active_topics = mastered_count + developing_count + weak_count + not_started_count
    overall_mastery_pct = (
        round(
            sum(
                s["average_mastery_percentage"] * s["total_topics"]
                for s in subject_summaries
            ) / total_active_topics,
            1
        )
        if total_active_topics > 0 else 0
    )

    return {
        "student_email": user["email"],
        "overall_mastery_percentage": overall_mastery_pct,
        "summary": {
            "total_topics": total_active_topics,
            "mastered": mastered_count,
            "developing": developing_count,
            "weak": weak_count,
            "not_started": not_started_count
        },
        "subjects": subject_summaries,
        "recommendations": recommendations
    }


@app.get("/teacher/student-mastery")
def get_teacher_student_mastery(
    user: dict = Depends(require_roles("teacher"))
):
    students = list(
        users_collection.find({"role": "student"}, {"_id": 0, "name": 1, "email": 1})
    )
    subjects = list(subjects_collection.find({"is_active": True}).sort("created_at", 1))
    topics = list(
        topics_collection.find({"is_active": True}).sort([("order", 1), ("created_at", 1)])
    )
    all_mastery = list(student_mastery_collection.find({}))

    topics_by_subject = {s["_id"]: [] for s in subjects}
    topic_by_id = {}
    for t in topics:
        topic_by_id[t["_id"]] = t
        if t["subject_id"] in topics_by_subject:
            topics_by_subject[t["subject_id"]].append(t)

    mastery_map = {}
    for m in all_mastery:
        mastery_map[(m["student_email"], m["topic_id"])] = m

    subject_meta = [
        {
            "id": str(s["_id"]),
            "code": s["code"],
            "name": s["name"],
            "topic_count": len(topics_by_subject.get(s["_id"], []))
        }
        for s in subjects
    ]

    student_rows = []
    for student in students:
        email = student["email"]
        mastered = 0
        developing = 0
        weak = 0
        not_started = 0
        practiced_sum = 0.0
        weak_topics = []
        subject_scores = {}

        for s in subjects:
            s_topics = topics_by_subject.get(s["_id"], [])
            s_sum = 0.0
            s_practiced = 0
            s_mastered = 0

            for t in s_topics:
                m = mastery_map.get((email, t["_id"]))
                attempts = int(m.get("attempts", 0)) if m else 0
                p_know = float(m.get("p_know", DEFAULT_P_KNOW)) if m else DEFAULT_P_KNOW
                status = classify_mastery(p_know, attempts)

                if status == "mastered":
                    mastered += 1
                    s_mastered += 1
                elif status == "developing":
                    developing += 1
                elif status == "weak":
                    weak += 1
                    weak_topics.append({
                        "subject_code": s["code"],
                        "topic_id": str(t["_id"]),
                        "topic_title": t["title"],
                        "mastery_percentage": round(p_know * 100, 1)
                    })
                else:
                    not_started += 1

                if attempts > 0:
                    s_sum += p_know
                    s_practiced += 1
                    practiced_sum += p_know

            subject_scores[s["code"]] = {
                "subject_name": s["name"],
                "mastery_percentage": (
                    round((s_sum / len(s_topics)) * 100, 1)
                    if len(s_topics) > 0 else 0
                ),
                "mastered_topics": s_mastered,
                "total_topics": len(s_topics),
                "practiced_topics": s_practiced
            }

        total_topics = len(topics)
        overall_pct = (
            round((practiced_sum / total_topics) * 100, 1)
            if total_topics > 0 else 0
        )

        student_rows.append({
            "name": student.get("name", "Student"),
            "email": email,
            "overall_mastery_percentage": overall_pct,
            "mastered": mastered,
            "developing": developing,
            "weak": weak,
            "not_started": not_started,
            "subject_scores": subject_scores,
            "weak_topics": weak_topics
        })

    return {
        "total_students": len(student_rows),
        "total_topics": len(topics),
        "subjects": subject_meta,
        "students": student_rows
    }



# ----------------------------------
# TEACHER QUESTION BANK & PSYCHOMETRIC ANALYTICS
# ----------------------------------

@app.get("/teacher/topic-questions")
def list_teacher_topic_questions(
    topic_id: str | None = None,
    user: dict = Depends(require_roles("teacher"))
):
    query = {"is_active": True}
    if topic_id:
        if not ObjectId.is_valid(topic_id):
            raise HTTPException(status_code=400, detail="Invalid topic ID")
        query["topic_id"] = ObjectId(topic_id)

    questions = list(
        topic_questions_collection.find(query).sort("created_at", -1)
    )

    return {
        "total_questions": len(questions),
        "questions": [
            {
                "id": str(q["_id"]),
                "subject_id": str(q["subject_id"]),
                "topic_id": str(q["topic_id"]),
                "question": q["question"],
                "difficulty": q.get("difficulty", "medium"),
                "options": q["options"],
                "correct_option_index": q.get("correct_option_index", 0),
                "explanation": q.get("explanation", ""),
                "created_by": q.get("created_by", ""),
                "created_at": q.get("created_at")
            }
            for q in questions
        ]
    }


@app.get("/teacher/psychometric-results")
def get_teacher_psychometric_results(
    user: dict = Depends(require_roles("teacher"))
):
    students = list(
        users_collection.find({"role": "student"}, {"_id": 0, "name": 1, "email": 1})
    )
    name_by_email = {s["email"]: s.get("name", "Student") for s in students}

    results = list(
        psychometric_results_collection.find({}).sort("created_at", -1)
    )

    formatted = []
    pct_sum = 0.0
    dim_totals = {}

    for r in results:
        email = r.get("student_email", "")
        pct = float(r.get("percentage", 0))
        pct_sum += pct

        dim_scores = r.get("dimension_scores", {}) or {}
        for dim, sc in dim_scores.items():
            if dim not in dim_totals:
                dim_totals[dim] = {"sum": 0.0, "count": 0}
            dim_totals[dim]["sum"] += float(sc.get("percentage", 0))
            dim_totals[dim]["count"] += 1

        formatted.append({
            "attempt_id": str(r["attempt_id"]),
            "student_name": name_by_email.get(email, email.split("@")[0] if email else "Student"),
            "student_email": email,
            "total_questions": r.get("total_questions", 0),
            "answered": r.get("answered", 0),
            "correct": r.get("correct", 0),
            "incorrect": r.get("incorrect", 0),
            "unanswered": r.get("unanswered", 0),
            "percentage": pct,
            "submitted_at": r.get("created_at")
        })

    dimension_averages = {
        dim: round(vals["sum"] / vals["count"], 1) if vals["count"] > 0 else 0
        for dim, vals in dim_totals.items()
    }

    avg_pct = round(pct_sum / len(formatted), 1) if formatted else 0

    return {
        "total_attempts": len(formatted),
        "average_percentage": avg_pct,
        "dimension_averages": dimension_averages,
        "results": formatted
    }



# ----------------------------------
# KNOWLEDGE GRAPH, HYBRID RECOMMENDER, PILOT ANALYTICS & ADMIN STATUS
# ----------------------------------

@app.get("/student/knowledge-graph")
def get_student_knowledge_graph(
    user: dict = Depends(require_roles("student"))
):
    subjects = list(subjects_collection.find({"is_active": True}).sort("created_at", 1))
    topics = list(
        topics_collection.find({"is_active": True}).sort([("order", 1), ("created_at", 1)])
    )
    mastery_docs = list(student_mastery_collection.find({"student_email": user["email"]}))
    mastery_by_topic = {m["topic_id"]: m for m in mastery_docs}

    graph = build_knowledge_graph(subjects, topics, mastery_by_topic)
    return {
        "student_email": user["email"],
        **graph
    }


@app.get("/student/recommendations/hybrid")
def get_student_hybrid_recommendations(
    top_k: int = 8,
    user: dict = Depends(require_roles("student"))
):
    subjects = list(subjects_collection.find({"is_active": True}).sort("created_at", 1))
    topics = list(
        topics_collection.find({"is_active": True}).sort([("order", 1), ("created_at", 1)])
    )
    all_mastery = list(student_mastery_collection.find({}))
    safe_k = max(1, min(20, top_k))

    return compute_hybrid_recommendations(
        student_email=user["email"],
        subjects=subjects,
        topics=topics,
        all_mastery_docs=all_mastery,
        top_k=safe_k
    )


@app.get("/teacher/analytics/pilot")
def get_teacher_pilot_analytics(
    user: dict = Depends(require_roles("teacher"))
):
    interactions = list(interactions_collection.find({}))
    total_interactions = len(interactions)

    pre_scores = [1 if i.get("is_correct") else 0 for i in interactions if i.get("quiz_type") == "pre_test"]
    post_scores = [1 if i.get("is_correct") else 0 for i in interactions if i.get("quiz_type") == "post_test"]
    pre_avg = round((sum(pre_scores) / len(pre_scores)) * 100, 1) if pre_scores else None
    post_avg = round((sum(post_scores) / len(post_scores)) * 100, 1) if post_scores else None
    learning_gain = round(post_avg - pre_avg, 1) if (pre_avg is not None and post_avg is not None) else None

    times = [float(i.get("time_spent_seconds", 0)) for i in interactions if float(i.get("time_spent_seconds", 0)) > 0]
    avg_time_seconds = round(sum(times) / len(times), 1) if times else 0

    # Class-wide weak units ranking
    subjects = list(subjects_collection.find({"is_active": True}))
    subject_by_id = {s["_id"]: s for s in subjects}
    topics = list(topics_collection.find({"is_active": True}))
    topic_by_id = {t["_id"]: t for t in topics}

    all_mastery = list(student_mastery_collection.find({}))
    by_topic = {}
    for m in all_mastery:
        tid = m.get("topic_id")
        if tid not in topic_by_id:
            continue
        entry = by_topic.setdefault(tid, {"sum_p": 0.0, "students": 0, "weak_students": 0})
        p_val = float(m.get("p_know", DEFAULT_P_KNOW))
        attempts = int(m.get("attempts", 0))
        if attempts > 0:
            entry["sum_p"] += p_val
            entry["students"] += 1
            if classify_mastery(p_val, attempts) == "weak":
                entry["weak_students"] += 1

    weak_units = []
    for tid, stats in by_topic.items():
        if stats["students"] == 0:
            continue
        t = topic_by_id[tid]
        subj = subject_by_id.get(t["subject_id"], {})
        avg_p = round((stats["sum_p"] / stats["students"]) * 100, 1)
        weak_units.append({
            "topic_id": str(tid),
            "topic_title": t["title"],
            "subject_code": subj.get("code", ""),
            "subject_name": subj.get("name", ""),
            "average_mastery_percentage": avg_p,
            "students_practiced": stats["students"],
            "weak_students": stats["weak_students"]
        })

    weak_units.sort(key=lambda w: (-w["weak_students"], w["average_mastery_percentage"]))

    return {
        "total_interactions": total_interactions,
        "average_time_seconds": avg_time_seconds,
        "pilot_study": {
            "pre_test_responses": len(pre_scores),
            "pre_test_average": pre_avg,
            "post_test_responses": len(post_scores),
            "post_test_average": post_avg,
            "learning_gain_percentage": learning_gain
        },
        "class_weak_units": weak_units[:8]
    }


@app.get("/teacher/analytics/export-csv")
def export_pilot_csv(
    user: dict = Depends(require_roles("teacher"))
):
    topics = {t["_id"]: t["title"] for t in topics_collection.find({})}
    subjects = {s["_id"]: s["code"] for s in subjects_collection.find({})}
    interactions = list(interactions_collection.find({}).sort("created_at", -1))

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "timestamp_utc",
        "student_hash",
        "subject_code",
        "topic_title",
        "quiz_type",
        "difficulty",
        "is_correct",
        "time_spent_seconds",
        "p_know_before",
        "p_know_after"
    ])

    for i in interactions:
        email = i.get("student_email", "")
        # Anonymize email for research export
        student_hash = f"S-{abs(hash(email)) % 100000:05d}" if email else "S-00000"
        created = i.get("created_at")
        writer.writerow([
            created.isoformat() if created else "",
            student_hash,
            subjects.get(i.get("subject_id"), ""),
            topics.get(i.get("topic_id"), ""),
            i.get("quiz_type", "practice"),
            i.get("difficulty", "medium"),
            int(bool(i.get("is_correct", False))),
            i.get("time_spent_seconds", 0),
            i.get("p_know_before", ""),
            i.get("p_know_after", "")
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=personalised_learner_pilot_log.csv"}
    )


@app.patch("/admin/users/{email}/status")
def update_admin_user_status(
    email: str,
    payload: UserStatusUpdate,
    user: dict = Depends(require_roles())
):
    target = users_collection.find_one({"email": email})
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if target.get("role") == "admin" and payload.status == "suspended":
        raise HTTPException(status_code=400, detail="Cannot suspend an admin account")

    users_collection.update_one(
        {"_id": target["_id"]},
        {"$set": {"status": payload.status, "updated_at": datetime.now(timezone.utc)}}
    )

    return {
        "message": f"User status updated to {payload.status}",
        "email": email,
        "status": payload.status
    }
