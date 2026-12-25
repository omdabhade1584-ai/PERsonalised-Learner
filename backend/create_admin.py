
import os
from datetime import datetime, timezone

from dotenv import load_dotenv
from database import users_collection
from auth import hash_password

load_dotenv()

admin_email = os.getenv("ADMIN_EMAIL")
admin_password = os.getenv("ADMIN_PASSWORD")
admin_name = os.getenv("ADMIN_NAME", "Administrator")

if not admin_email or not admin_password:
    raise RuntimeError(
        "ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env"
    )

if len(admin_password) < 12:
    raise ValueError("Admin password must be at least 12 characters long.")

existing_admin = users_collection.find_one({
    "email": admin_email,
    "role": "admin"
})

if existing_admin:
    users_collection.update_one(
        {"_id": existing_admin["_id"]},
        {
            "$set": {
                "name": admin_name,
                "password": hash_password(admin_password),
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    print("Existing admin credentials updated successfully!")

else:
    admin = {
        "name": admin_name,
        "email": admin_email,
        "password": hash_password(admin_password),
        "role": "admin",
        "created_at": datetime.now(timezone.utc)
    }

    users_collection.insert_one(admin)

    print("Admin account created successfully!")