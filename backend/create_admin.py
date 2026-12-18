
from database import users_collection
from auth import hash_password
from datetime import datetime, timezone

admin_email = "admin@example.com"
admin_password = "Admin@12345"

# Check whether admin already exists
existing_admin = users_collection.find_one({
    "email": admin_email
})

if existing_admin:
    print("Admin account already exists!")
else:
    admin = {
        "name": "Administrator",
        "email": admin_email,
        "password": hash_password(admin_password),
        "role": "admin",
        "created_at": datetime.now(timezone.utc)
    }

    users_collection.insert_one(admin)

    print("Admin account created successfully!")
