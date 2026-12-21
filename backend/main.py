from database import student_learning_collection
from fastapi import FastAPI, HTTPException, Depends
from auth import require_roles
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timezone
from models import UserLogin
from auth import verify_password, create_access_token

from database import users_collection
from models import UserRegister
from auth import hash_password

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
    return {
        "message": "Welcome to Teacher Dashboard",
        "user": user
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