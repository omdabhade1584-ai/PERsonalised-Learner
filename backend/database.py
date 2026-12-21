from pymongo import MongoClient
# Connect to local MongoDB
client = MongoClient("mongodb://127.0.0.1:27017/")

# Create database
db = client["personalised_learner"]

# Create users collection
users_collection = db["users"]
student_learning_collection = db["student_learning"]

# Test connection
try:
    client.admin.command("ping")
    print("MongoDB connected successfully!")
except Exception as e:
    print("MongoDB connection failed:", e)
