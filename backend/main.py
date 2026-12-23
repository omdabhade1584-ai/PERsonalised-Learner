import os
from datetime import datetime, timezone
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from auth import require_roles, verify_password, create_access_token, hash_password
from database import users_collection, student_learning_collection
from models import UserLogin, UserRegister, GoogleAuthRequest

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