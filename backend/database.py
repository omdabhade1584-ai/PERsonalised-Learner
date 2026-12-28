from pymongo import MongoClient
# Connect to local MongoDB
client = MongoClient("mongodb://127.0.0.1:27017/")

# Create database
db = client["personalised_learner"]

# Create users collection
users_collection = db["users"]
student_learning_collection = db["student_learning"]
psychometric_questions_collection = db["psychometric_questions"]
psychometric_attempts_collection = db["psychometric_attempts"]

# Test connection
try:
    client.admin.command("ping")
    print("MongoDB connected successfully!")
except Exception as e:
    print("MongoDB connection failed:", e)


psychometric_results_collection = db["psychometric_results"]
