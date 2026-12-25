
from datetime import datetime, timezone

from database import psychometric_questions_collection


questions = [
    {
        "question": "Find the next number: 3, 6, 12, 24, ?",
        "dimension": "logical_reasoning",
        "difficulty": "easy",
        "options": ["36", "42", "48", "54"],
        "correct_option_index": 2,
        "explanation": "Each number is multiplied by 2. Therefore, 24 × 2 = 48."
    },
    {
        "question": "Which number does not belong to the group?",
        "dimension": "logical_reasoning",
        "difficulty": "easy",
        "options": ["8", "27", "64", "100"],
        "correct_option_index": 3,
        "explanation": "8, 27 and 64 are perfect cubes. 100 is not a perfect cube."
    },
    {
        "question": "If CAT is coded as DBU by shifting each letter one position forward, how is DOG coded?",
        "dimension": "logical_reasoning",
        "difficulty": "easy",
        "options": ["EPH", "EOG", "FPH", "DPI"],
        "correct_option_index": 0,
        "explanation": "D becomes E, O becomes P and G becomes H. Therefore, DOG becomes EPH."
    },
    {
        "question": "All A are B. All B are C. Which conclusion must be true?",
        "dimension": "logical_reasoning",
        "difficulty": "medium",
        "options": [
            "All C are A",
            "All A are C",
            "Some C are not B",
            "No A are C"
        ],
        "correct_option_index": 1,
        "explanation": "Since every A belongs to B and every B belongs to C, every A must belong to C."
    },
    {
        "question": "Ravi is taller than Amit. Amit is taller than Kiran. Who is the shortest?",
        "dimension": "logical_reasoning",
        "difficulty": "easy",
        "options": ["Ravi", "Amit", "Kiran", "Cannot be determined"],
        "correct_option_index": 2,
        "explanation": "The height order is Ravi > Amit > Kiran. Therefore, Kiran is the shortest."
    }
]


inserted = 0
skipped = 0

for question in questions:
    existing = psychometric_questions_collection.find_one({
        "question": question["question"],
        "dimension": question["dimension"]
    })

    if existing:
        skipped += 1
        continue

    question.update({
        "created_by": "seed_script",
        "created_at": datetime.now(timezone.utc),
        "is_active": True
    })

    psychometric_questions_collection.insert_one(question)
    inserted += 1


print(f"Questions inserted: {inserted}")
print(f"Duplicate questions skipped: {skipped}")
