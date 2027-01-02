import os
from dotenv import load_dotenv
from pymongo import MongoClient

try:
    import certifi
except ImportError:
    certifi = None

load_dotenv()

# Use MONGO_URI from backend/.env for remote MongoDB (e.g. Atlas).
# Falls back to local MongoDB if MONGO_URI is not set.
MONGO_URI = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/").strip()
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "personalised_learner").strip()

client_options = {"serverSelectionTimeoutMS": 10000}
if MONGO_URI.startswith("mongodb+srv://") and certifi is not None:
    client_options["tlsCAFile"] = certifi.where()

# Connect to MongoDB
client = MongoClient(MONGO_URI, **client_options)

# Select database
db = client[MONGO_DB_NAME]

# Collections
users_collection = db["users"]
student_learning_collection = db["student_learning"]
psychometric_questions_collection = db["psychometric_questions"]
psychometric_attempts_collection = db["psychometric_attempts"]
psychometric_results_collection = db["psychometric_results"]
subjects_collection = db["subjects"]
topics_collection = db["topics"]
topic_questions_collection = db["topic_questions"]
student_mastery_collection = db["student_mastery"]
interactions_collection = db["interactions"]

# Test connection
try:
    client.admin.command("ping")
    target = "remote MongoDB" if "127.0.0.1" not in MONGO_URI and "localhost" not in MONGO_URI else "local MongoDB"
    print(f"MongoDB connected successfully ({target}: {MONGO_DB_NAME})!")
except Exception:
    print("MongoDB connection failed. Check your connection settings and network access.")
