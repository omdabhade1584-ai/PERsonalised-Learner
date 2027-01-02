from datetime import datetime, timezone

from database import subjects_collection, topics_collection


SEED_DATA = [
    {
        "name": "Python Programming",
        "code": "PY101",
        "description": "Foundations of Python including data types, control flow, functions, and object-oriented programming.",
        "difficulty": "beginner",
        "topics": [
            {
                "title": "Variables & Data Types",
                "order": 1,
                "description": "Primitive types, type casting, lists, tuples, dictionaries, and sets.",
                "prerequisites": [],
                "learning_materials": [
                    {
                        "title": "Python Official Tutorial — An Informal Introduction",
                        "url": "https://docs.python.org/3/tutorial/introduction.html",
                        "type": "article",
                    },
                    {
                        "title": "Python Data Structures Guide",
                        "url": "https://docs.python.org/3/tutorial/datastructures.html",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Control Flow & Loops",
                "order": 2,
                "description": "Conditional statements (if/elif/else), for/while loops, break, continue, and comprehensions.",
                "prerequisites": ["Variables & Data Types"],
                "learning_materials": [
                    {
                        "title": "Python Control Flow Tools",
                        "url": "https://docs.python.org/3/tutorial/controlflow.html",
                        "type": "article",
                    },
                    {
                        "title": "W3Schools Python Conditions & Loops",
                        "url": "https://www.w3schools.com/python/python_conditions.asp",
                        "type": "practice",
                    },
                ],
            },
            {
                "title": "Functions & Modules",
                "order": 3,
                "description": "Defining functions, arguments, return values, scope, lambda functions, and importing modules.",
                "prerequisites": ["Control Flow & Loops"],
                "learning_materials": [
                    {
                        "title": "Defining Functions in Python",
                        "url": "https://docs.python.org/3/tutorial/controlflow.html#defining-functions",
                        "type": "article",
                    },
                    {
                        "title": "Python Modules Overview",
                        "url": "https://docs.python.org/3/tutorial/modules.html",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Object-Oriented Programming",
                "order": 4,
                "description": "Classes, objects, inheritance, encapsulation, polymorphism, and dunder methods.",
                "prerequisites": ["Functions & Modules"],
                "learning_materials": [
                    {
                        "title": "Python Classes Official Guide",
                        "url": "https://docs.python.org/3/tutorial/classes.html",
                        "type": "article",
                    },
                    {
                        "title": "Real Python — OOP in Python 3",
                        "url": "https://realpython.com/python3-object-oriented-programming/",
                        "type": "article",
                    },
                ],
            },
        ],
    },
    {
        "name": "Data Structures & Algorithms",
        "code": "DSA201",
        "description": "Essential linear and non-linear data structures with algorithmic problem solving.",
        "difficulty": "intermediate",
        "topics": [
            {
                "title": "Arrays & Strings",
                "order": 1,
                "description": "Contiguous memory, indexing, two-pointer techniques, and sliding window basics.",
                "prerequisites": [],
                "learning_materials": [
                    {
                        "title": "GeeksforGeeks — Arrays Data Structure",
                        "url": "https://www.geeksforgeeks.org/array-data-structure/",
                        "type": "article",
                    },
                    {
                        "title": "GeeksforGeeks — Strings Overview",
                        "url": "https://www.geeksforgeeks.org/string-data-structure/",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Linked Lists",
                "order": 2,
                "description": "Singly and doubly linked lists, insertion, deletion, reversal, and cycle detection.",
                "prerequisites": ["Arrays & Strings"],
                "learning_materials": [
                    {
                        "title": "GeeksforGeeks — Linked List Guide",
                        "url": "https://www.geeksforgeeks.org/data-structures/linked-list/",
                        "type": "article",
                    },
                ],
            },
            {
                "title": "Stacks & Queues",
                "order": 3,
                "description": "LIFO/FIFO principles, expression evaluation, BFS queues, and monotonic stacks.",
                "prerequisites": ["Linked Lists"],
                "learning_materials": [
                    {
                        "title": "GeeksforGeeks — Stack Data Structure",
                        "url": "https://www.geeksforgeeks.org/stack-data-structure/",
                        "type": "article",
                    },
                    {
                        "title": "GeeksforGeeks — Queue Data Structure",
                        "url": "https://www.geeksforgeeks.org/queue-data-structure/",
                        "type": "article",
                    },
                ],
            },
            {
                "title": "Trees & Graphs",
                "order": 4,
                "description": "Binary trees, BSTs, tree traversals, graph representations, DFS, and BFS.",
                "prerequisites": ["Stacks & Queues"],
                "learning_materials": [
                    {
                        "title": "GeeksforGeeks — Tree Data Structure",
                        "url": "https://www.geeksforgeeks.org/introduction-to-tree-data-structure/",
                        "type": "article",
                    },
                    {
                        "title": "GeeksforGeeks — Graph Data Structure",
                        "url": "https://www.geeksforgeeks.org/graph-data-structure-and-algorithms/",
                        "type": "article",
                    },
                ],
            },
        ],
    },
    {
        "name": "Database Management Systems",
        "code": "DBMS201",
        "description": "Relational design, SQL querying, normalization, indexing, and ACID transactions.",
        "difficulty": "intermediate",
        "topics": [
            {
                "title": "Relational Model & ER Diagrams",
                "order": 1,
                "description": "Entities, attributes, relationships, keys, cardinality, and relational schemas.",
                "prerequisites": [],
                "learning_materials": [
                    {
                        "title": "GeeksforGeeks — ER Model Introduction",
                        "url": "https://www.geeksforgeeks.org/introduction-of-er-model/",
                        "type": "article",
                    },
                ],
            },
            {
                "title": "SQL Queries & Joins",
                "order": 2,
                "description": "SELECT, WHERE, GROUP BY, HAVING, subqueries, and INNER/LEFT/RIGHT/FULL joins.",
                "prerequisites": ["Relational Model & ER Diagrams"],
                "learning_materials": [
                    {
                        "title": "SQL Tutorial — W3Schools",
                        "url": "https://www.w3schools.com/sql/",
                        "type": "practice",
                    },
                    {
                        "title": "PostgreSQL SQL Language Reference",
                        "url": "https://www.postgresql.org/docs/current/tutorial-sql.html",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Normalization (1NF–BCNF)",
                "order": 3,
                "description": "Functional dependencies, anomalies, 1NF, 2NF, 3NF, and Boyce-Codd Normal Form.",
                "prerequisites": ["SQL Queries & Joins"],
                "learning_materials": [
                    {
                        "title": "GeeksforGeeks — Normal Forms in DBMS",
                        "url": "https://www.geeksforgeeks.org/normal-forms-in-dbms/",
                        "type": "article",
                    },
                ],
            },
            {
                "title": "Indexing & Transactions",
                "order": 4,
                "description": "B-Tree indexes, query performance, ACID properties, locking, and isolation levels.",
                "prerequisites": ["Normalization (1NF–BCNF)"],
                "learning_materials": [
                    {
                        "title": "PostgreSQL — Transactions Tutorial",
                        "url": "https://www.postgresql.org/docs/current/tutorial-transactions.html",
                        "type": "article",
                    },
                    {
                        "title": "GeeksforGeeks — Indexing in Databases",
                        "url": "https://www.geeksforgeeks.org/indexing-in-databases-set-1/",
                        "type": "notes",
                    },
                ],
            },
        ],
    },
]


def seed_subjects():
    now = datetime.now(timezone.utc)
    subjects_inserted = 0
    subjects_skipped = 0
    topics_inserted = 0
    topics_skipped = 0

    for subject_item in SEED_DATA:
        existing_subject = subjects_collection.find_one(
            {"code": subject_item["code"], "is_active": True}
        )

        if existing_subject:
            subject_oid = existing_subject["_id"]
            subjects_skipped += 1
        else:
            res = subjects_collection.insert_one(
                {
                    "name": subject_item["name"],
                    "code": subject_item["code"],
                    "description": subject_item["description"],
                    "difficulty": subject_item["difficulty"],
                    "created_by": "seed_script",
                    "created_at": now,
                    "is_active": True,
                }
            )
            subject_oid = res.inserted_id
            subjects_inserted += 1

        topic_id_by_title = {}

        for topic_item in subject_item["topics"]:
            existing_topic = topics_collection.find_one(
                {
                    "subject_id": subject_oid,
                    "title": topic_item["title"],
                    "is_active": True,
                }
            )

            if existing_topic:
                topic_id_by_title[topic_item["title"]] = existing_topic["_id"]
                topics_skipped += 1
                continue

            prereq_ids = [
                topic_id_by_title[title]
                for title in topic_item["prerequisites"]
                if title in topic_id_by_title
            ]

            materials = [
                {
                    "title": mat["title"],
                    "url": mat["url"],
                    "type": mat["type"],
                    "added_by": "seed_script",
                    "added_at": now,
                }
                for mat in topic_item["learning_materials"]
            ]

            res = topics_collection.insert_one(
                {
                    "subject_id": subject_oid,
                    "title": topic_item["title"],
                    "description": topic_item["description"],
                    "order": topic_item["order"],
                    "prerequisite_topic_ids": prereq_ids,
                    "learning_materials": materials,
                    "created_by": "seed_script",
                    "created_at": now,
                    "is_active": True,
                }
            )
            topic_id_by_title[topic_item["title"]] = res.inserted_id
            topics_inserted += 1

    print(f"Subjects inserted: {subjects_inserted}, skipped: {subjects_skipped}")
    print(f"Topics inserted: {topics_inserted}, skipped: {topics_skipped}")


if __name__ == "__main__":
    seed_subjects()
