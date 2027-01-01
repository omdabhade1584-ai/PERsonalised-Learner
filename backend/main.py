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

load_dotenv()

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()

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
                "role": 1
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
        "users": users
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
