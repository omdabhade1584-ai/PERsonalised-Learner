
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
    },

    {
        "question": "Find the next number: 5, 10, 20, 40, ?",
        "dimension": "numerical_ability",
        "difficulty": "easy",
        "options": ["60", "70", "80", "90"],
        "correct_option_index": 2,
        "explanation": "Each number is multiplied by 2. Therefore, 40 × 2 = 80."
    },
    {
        "question": "What is 25% of 240?",
        "dimension": "numerical_ability",
        "difficulty": "easy",
        "options": ["40", "50", "60", "80"],
        "correct_option_index": 2,
        "explanation": "25% of 240 = (25 / 100) × 240 = 60."
    },
    {
        "question": "The ratio of boys to girls in a class is 3:2. If there are 30 students, how many are boys?",
        "dimension": "numerical_ability",
        "difficulty": "medium",
        "options": ["12", "15", "18", "20"],
        "correct_option_index": 2,
        "explanation": "Total ratio parts = 3 + 2 = 5. One part = 30 / 5 = 6. Boys = 3 × 6 = 18."
    },
    {
        "question": "A product costs ₹800. Its price increases by 10%. What is the new price?",
        "dimension": "numerical_ability",
        "difficulty": "easy",
        "options": ["₹840", "₹860", "₹880", "₹900"],
        "correct_option_index": 2,
        "explanation": "10% of 800 = 80. New price = 800 + 80 = ₹880."
    },
    {
        "question": "Find the average of 12, 18, 20, 25 and 25.",
        "dimension": "numerical_ability",
        "difficulty": "medium",
        "options": ["18", "19", "20", "21"],
        "correct_option_index": 2,
        "explanation": "Sum = 100. Average = 100 / 5 = 20."
    },

    {
        "question": "Choose the synonym of 'Abundant'.",
        "dimension": "verbal_reasoning",
        "difficulty": "easy",
        "options": ["Rare", "Plentiful", "Empty", "Limited"],
        "correct_option_index": 1,
        "explanation": "Abundant means existing in large quantities. Plentiful is its synonym."
    },
    {
        "question": "Choose the antonym of 'Expand'.",
        "dimension": "verbal_reasoning",
        "difficulty": "easy",
        "options": ["Increase", "Extend", "Contract", "Enlarge"],
        "correct_option_index": 2,
        "explanation": "Expand means to become larger. Contract means to become smaller."
    },
    {
        "question": "Complete the sentence: Neither Rahul nor his friends _____ present.",
        "dimension": "verbal_reasoning",
        "difficulty": "medium",
        "options": ["was", "were", "is", "has"],
        "correct_option_index": 1,
        "explanation": "With neither...nor, the verb agrees with the nearer subject. Friends is plural, so were is correct."
    },
    {
        "question": "Choose the grammatically correct sentence.",
        "dimension": "verbal_reasoning",
        "difficulty": "medium",
        "options": [
            "She do not like coffee.",
            "She does not likes coffee.",
            "She does not like coffee.",
            "She don't likes coffee."
        ],
        "correct_option_index": 2,
        "explanation": "After does not, the main verb takes its base form: like."
    },
    {
        "question": "Book is to Reading as Fork is to _____.",
        "dimension": "verbal_reasoning",
        "difficulty": "easy",
        "options": ["Writing", "Drawing", "Eating", "Cooking"],
        "correct_option_index": 2,
        "explanation": "A book is used for reading, while a fork is used for eating."
    },

    {
        "question": "Find the next letter: A, C, E, G, ?",
        "dimension": "abstract_reasoning",
        "difficulty": "easy",
        "options": ["H", "I", "J", "K"],
        "correct_option_index": 1,
        "explanation": "The sequence skips one letter each time: A, C, E, G, I."
    },
    {
        "question": "Which shape has the greatest number of sides?",
        "dimension": "abstract_reasoning",
        "difficulty": "easy",
        "options": ["Triangle", "Pentagon", "Hexagon", "Octagon"],
        "correct_option_index": 3,
        "explanation": "An octagon has eight sides, more than the other listed shapes."
    },
    {
        "question": "Find the next number: 1, 4, 9, 16, 25, ?",
        "dimension": "abstract_reasoning",
        "difficulty": "medium",
        "options": ["30", "32", "36", "49"],
        "correct_option_index": 2,
        "explanation": "These are consecutive square numbers: 1², 2², 3², 4², 5². The next is 6² = 36."
    },
    {
        "question": "If ▲ = 3, ■ = 4 and ● = 1, what is ▲ + ■ × ●?",
        "dimension": "abstract_reasoning",
        "difficulty": "medium",
        "options": ["7", "12", "15", "9"],
        "correct_option_index": 0,
        "explanation": "Using order of operations: 3 + (4 × 1) = 7."
    },
    {
        "question": "Which pair follows the same relationship as 2 : 4?",
        "dimension": "abstract_reasoning",
        "difficulty": "medium",
        "options": ["3 : 6", "4 : 12", "5 : 15", "6 : 18"],
        "correct_option_index": 0,
        "explanation": "The second number is twice the first: 2 × 2 = 4 and 3 × 2 = 6."
    },

    {
        "question": "A person has 3 boxes containing 4 balls each. How many balls are there in total?",
        "dimension": "problem_solving",
        "difficulty": "easy",
        "options": ["7", "10", "12", "16"],
        "correct_option_index": 2,
        "explanation": "There are 3 boxes with 4 balls each: 3 × 4 = 12."
    },
    {
        "question": "A train travels 120 km in 2 hours. What is its average speed?",
        "dimension": "problem_solving",
        "difficulty": "easy",
        "options": ["40 km/h", "50 km/h", "60 km/h", "80 km/h"],
        "correct_option_index": 2,
        "explanation": "Speed = Distance / Time = 120 / 2 = 60 km/h."
    },
    {
        "question": "A shopkeeper buys an item for ₹500 and sells it for ₹600. What is the profit percentage?",
        "dimension": "problem_solving",
        "difficulty": "medium",
        "options": ["10%", "15%", "20%", "25%"],
        "correct_option_index": 2,
        "explanation": "Profit = 600 - 500 = ₹100. Profit percentage = (100 / 500) × 100 = 20%."
    },
    {
        "question": "A tank can be filled by a pipe in 6 hours. What fraction of the tank is filled in 2 hours at a constant rate?",
        "dimension": "problem_solving",
        "difficulty": "medium",
        "options": ["1/2", "1/3", "1/4", "2/3"],
        "correct_option_index": 1,
        "explanation": "In 2 hours, the pipe fills 2/6 = 1/3 of the tank."
    },
    {
        "question": "A student scores 72 marks out of 90. What percentage did the student score?",
        "dimension": "problem_solving",
        "difficulty": "easy",
        "options": ["70%", "75%", "80%", "85%"],
        "correct_option_index": 2,
        "explanation": "Percentage = (72 / 90) × 100 = 80%."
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
