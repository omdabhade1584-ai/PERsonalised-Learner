from fastapi import FastAPI

# Create FastAPI application
app = FastAPI(
    title="Personalised Learner API",
    description="Backend API for the Personalised Learner project",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "message": "Welcome to Personalised Learner!",
        "status": "Backend is running successfully"
    }