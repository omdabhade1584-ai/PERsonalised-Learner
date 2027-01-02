"""
Seed official IMCC Pune MCA First Year (Semester I) syllabus:
- Python Programming (IT11) — 8 units
- Data Structure and Algorithms (IT12) — 6 units
- Advanced DBMS (IT13) — 6 units
- Network Technologies and Infrastructure Management (IT14) — 6 units

Safe & idempotent:
- Soft-deactivates earlier placeholder seed subjects (PY101, DSA201, DBMS201)
  without deleting any documents.
- Upserts/skips existing syllabus records so it can be run multiple times.
"""

from datetime import datetime, timezone

from database import subjects_collection, topics_collection


PLACEHOLDER_CODES = ["PY101", "DSA201", "DBMS201"]

MCA_SEM1_SYLLABUS = [
    {
        "name": "Python Programming",
        "code": "IT11",
        "description": (
            "MCA Sem I (IMCC Pune): Python fundamentals, OOP, functions & modules, "
            "NumPy/Pandas/Matplotlib, regular expressions, exception handling, multithreading, "
            "SQL/NoSQL databases with Python, and AI data preprocessing."
        ),
        "difficulty": "beginner",
        "topics": [
            {
                "title": "Unit 1: Introduction",
                "order": 1,
                "weightage": 20,
                "sessions": 10,
                "description": (
                    "1.1 Data Types & Operators; 1.2 Object Types (Numbers, Strings, Lists, "
                    "Dictionaries, Tuples, List Comprehension); 1.3 Program Flow Control "
                    "(if/else/elif, for/while loops, pass, continue, break, else); "
                    "1.4 File Operations (read, readline, readlines, write, writelines, seek)."
                ),
                "prerequisites": [],
                "learning_materials": [
                    {
                        "title": "Python Official — Getting Started",
                        "url": "https://www.python.org/about/gettingstarted/",
                        "type": "article",
                    },
                    {
                        "title": "W3Schools — Python Intro",
                        "url": "https://www.w3schools.com/python/python_intro.asp",
                        "type": "notes",
                    },
                    {
                        "title": "Harvard CS50P — Python",
                        "url": "https://cs50.harvard.edu/python/2022/",
                        "type": "video",
                    },
                ],
            },
            {
                "title": "Unit 2: Object Oriented Programming",
                "order": 2,
                "weightage": 15,
                "sessions": 7,
                "description": (
                    "2.1 Classes, objects, method calls & member access; 2.2 Setter & getter methods; "
                    "2.3 Constructors & destructors; 2.4 Inheritance, super class & operator overloading; "
                    "2.5 Static & class methods; 2.6 Delegation & container."
                ),
                "prerequisites": ["Unit 1: Introduction"],
                "learning_materials": [
                    {
                        "title": "Python Official Tutorial — Classes",
                        "url": "https://docs.python.org/3/tutorial/classes.html",
                        "type": "article",
                    },
                ],
            },
            {
                "title": "Unit 3: Python Functions, Modules & Packages",
                "order": 3,
                "weightage": 15,
                "sessions": 7,
                "description": (
                    "3.1 Scope, nested functions, nonlocal, built-in functions, arguments & lambda; "
                    "3.2 Decorators & generators; 3.3 Modules & namespaces (math, random, datetime, "
                    "map, filter, reduce); 3.4 Packages, user-defined modules, asyncio & intro to FastAPI."
                ),
                "prerequisites": ["Unit 1: Introduction"],
                "learning_materials": [
                    {
                        "title": "Real Python — Async IO in Python",
                        "url": "https://realpython.com/async-io-python/",
                        "type": "article",
                    },
                    {
                        "title": "TutorialsPoint — FastAPI Introduction",
                        "url": "https://www.tutorialspoint.com/fastapi/fastapi_introduction.htm",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Unit 4: Introduction to Python Libraries",
                "order": 4,
                "weightage": 15,
                "sessions": 6,
                "description": (
                    "4.1 NumPy (arrays, scalars, universal array functions); "
                    "4.2 Pandas (Series, DataFrames, missing data, drop/select, alignment, rank, sort); "
                    "Matplotlib (line, bar, pie, scatter plot & histogram)."
                ),
                "prerequisites": ["Unit 3: Python Functions, Modules & Packages"],
                "learning_materials": [
                    {
                        "title": "Python Official — Data Structures & Modules",
                        "url": "https://docs.python.org/3/tutorial/datastructures.html",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Unit 5: Regular Expressions",
                "order": 5,
                "weightage": 10,
                "sessions": 4,
                "description": (
                    "5.1 Metacharacters; 5.2 Common patterns; 5.3 Lookahead & lookbehind; "
                    "5.4 Building regex patterns; 5.5 Matching & searching (email, password, URL "
                    "validation, text cleaning, dates/times, CSV parsing)."
                ),
                "prerequisites": ["Unit 1: Introduction"],
                "learning_materials": [
                    {
                        "title": "Python Official — re Module (Regex)",
                        "url": "https://docs.python.org/3/library/re.html",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Unit 6: Exception Handling & Multithreading",
                "order": 6,
                "weightage": 10,
                "sessions": 4,
                "description": (
                    "6.1 Exception handling (try, except, finally, raise); "
                    "6.2 Multithreading & thread synchronization (sleep(), join())."
                ),
                "prerequisites": [
                    "Unit 2: Object Oriented Programming",
                    "Unit 3: Python Functions, Modules & Packages",
                ],
                "learning_materials": [
                    {
                        "title": "Python Official — Errors and Exceptions",
                        "url": "https://docs.python.org/3/tutorial/errors.html",
                        "type": "article",
                    },
                ],
            },
            {
                "title": "Unit 7: Using Databases in Python",
                "order": 7,
                "weightage": 15,
                "sessions": 7,
                "description": (
                    "7.1 SQL & NoSQL databases; 7.2 MySQL & MongoDB with Python (pymongo); "
                    "7.3 Databases & collections; 7.4 CRUD operations; 7.5 Aggregation API."
                ),
                "prerequisites": ["Unit 6: Exception Handling & Multithreading"],
                "learning_materials": [
                    {
                        "title": "GeeksforGeeks — Python SQLite",
                        "url": "https://www.geeksforgeeks.org/python-sqlite/",
                        "type": "article",
                    },
                    {
                        "title": "MongoDB Learn Platform",
                        "url": "https://learn.mongodb.com/",
                        "type": "practice",
                    },
                ],
            },
            {
                "title": "Unit 8: Enhancing AI Knowledge with Python",
                "order": 8,
                "weightage": None,
                "sessions": None,
                "description": (
                    "8.1 Data preprocessing & transformation (missing values, normalization, "
                    "standardization, categorical encoding, feature scaling, dimensionality reduction); "
                    "8.2 Applications (synthetic data, text augmentation, image enhancement, data balancing, "
                    "Transformers, Diffusers, OpenAI API)."
                ),
                "prerequisites": ["Unit 4: Introduction to Python Libraries"],
                "learning_materials": [
                    {
                        "title": "Coursera — Python Courses",
                        "url": "https://www.coursera.org/courses?query=python",
                        "type": "practice",
                    },
                ],
            },
        ],
    },
    {
        "name": "Data Structure and Algorithms",
        "code": "IT12",
        "description": (
            "MCA Sem I (IMCC Pune, PCC - 3 Credits): Linked Lists, Stacks & Queues, Trees, "
            "Graphs, Searching & Sorting, Hashing, Heaps, and AI-based applications of data structures."
        ),
        "difficulty": "intermediate",
        "topics": [
            {
                "title": "Unit 1: Linked List",
                "order": 1,
                "weightage": 20,
                "sessions": 10,
                "description": (
                    "1.1 Introduction; 1.2 Singly Linked List; 1.3 Doubly Linked List; "
                    "1.4 Circular Linked List."
                ),
                "prerequisites": [],
                "learning_materials": [
                    {
                        "title": "W3Schools — DSA Introduction",
                        "url": "https://www.w3schools.com/dsa/dsa_intro.php",
                        "type": "article",
                    },
                ],
            },
            {
                "title": "Unit 2: Stack and Queue",
                "order": 2,
                "weightage": 20,
                "sessions": 10,
                "description": (
                    "2.1 Introduction; 2.2 Stack using linked list; 2.3 Recursion using stack; "
                    "2.4 Queue using linked list; 2.5 Circular queue; 2.6 Priority queue; 2.7 De-queue."
                ),
                "prerequisites": ["Unit 1: Linked List"],
                "learning_materials": [
                    {
                        "title": "TutorialsPoint — Data Structures & Algorithms",
                        "url": "https://www.tutorialspoint.com/data_structures_algorithms/index.htm",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Unit 3: Tree",
                "order": 3,
                "weightage": 20,
                "sessions": 8,
                "description": (
                    "3.1 Introduction; 3.2 Binary Search Tree; 3.3 AVL Tree; "
                    "3.4 Red-Black Tree; 3.5 Segment Tree (min/max/sum range queries)."
                ),
                "prerequisites": ["Unit 2: Stack and Queue"],
                "learning_materials": [
                    {
                        "title": "Google Tech Dev Guide — DSA Path",
                        "url": "https://techdevguide.withgoogle.com/paths/data-structures-and-algorithms/",
                        "type": "practice",
                    },
                ],
            },
            {
                "title": "Unit 4: Graph",
                "order": 4,
                "weightage": 20,
                "sessions": 8,
                "description": (
                    "4.1 Introduction; 4.2 Directed & Undirected Graph; "
                    "4.3 Adjacency Matrix & Adjacency List; 4.4 Graph Traversals (BFS & DFS)."
                ),
                "prerequisites": ["Unit 3: Tree"],
                "learning_materials": [
                    {
                        "title": "NPTEL — Data Structures & Algorithms",
                        "url": "https://nptel.ac.in/courses/106102064",
                        "type": "video",
                    },
                ],
            },
            {
                "title": "Unit 5: Searching and Sorting",
                "order": 5,
                "weightage": 20,
                "sessions": 9,
                "description": (
                    "5.1 Linear Search; 5.2 Binary Search; 5.4 Sorting (Merge Sort, Quick Sort, Bubble Sort); "
                    "5.5 Heap (Min heap & Max heap); 5.6 Hashing (Hash Table & Hash Function)."
                ),
                "prerequisites": ["Unit 2: Stack and Queue"],
                "learning_materials": [
                    {
                        "title": "Coursera — DSA Specialization",
                        "url": "https://www.coursera.org/specializations/data-structures-algorithms",
                        "type": "practice",
                    },
                ],
            },
            {
                "title": "Unit 6: AI-based Applications of Data Structures",
                "order": 6,
                "weightage": None,
                "sessions": None,
                "description": (
                    "6.1 Trees in Decision Making; 6.2 Graphs in Pathfinding & Networks; "
                    "6.3 Queues in AI Search Algorithms; 6.4 Linked Lists in Dynamic Data Handling; "
                    "6.5 Hash Tables in Fast Data Retrieval; 6.6 Stacks in Backtracking Algorithms."
                ),
                "prerequisites": [
                    "Unit 4: Graph",
                    "Unit 5: Searching and Sorting",
                ],
                "learning_materials": [
                    {
                        "title": "Google Tech Dev Guide — DSA Path",
                        "url": "https://techdevguide.withgoogle.com/paths/data-structures-and-algorithms/",
                        "type": "article",
                    },
                ],
            },
        ],
    },
    {
        "name": "Advanced DBMS",
        "code": "IT13",
        "description": (
            "MCA Sem I (IMCC Pune, PCC - 3 Credits): Relational modeling & normalization, SQL, "
            "NoSQL with MongoDB, Graph databases, Time-series databases, and AI Search/RAG/MCP."
        ),
        "difficulty": "intermediate",
        "topics": [
            {
                "title": "Unit 1: Introduction to Relational Databases Language",
                "order": 1,
                "weightage": 20,
                "sessions": 10,
                "description": (
                    "1.1 Database background, conceptual & physical models, entities, attributes, "
                    "relationships; 1.2 ER Modeling (ERDs); 1.3 Normalization (up to 3NF), business rules & "
                    "case studies; 1.4 ACID Properties."
                ),
                "prerequisites": [],
                "learning_materials": [
                    {
                        "title": "DB-Engines — Database Ranking",
                        "url": "https://db-engines.com/en/ranking",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Unit 2: Structured Query Language",
                "order": 2,
                "weightage": 30,
                "sessions": 13,
                "description": (
                    "2.1 DDL (Table, View, Sequence, Synonyms); 2.2 DML (Insert/Update/Delete/Merge); "
                    "2.3 TCL (Commit/Rollback/Savepoint); 2.4 SELECT, WHERE, ORDER BY, JOIN; "
                    "2.5–2.6 Constraints (NOT NULL, UNIQUE, PK, FK, CHECK); 2.7 Indexes; "
                    "2.8 Single-row functions; 2.9 Group functions (COUNT, MIN, MAX, SUM)."
                ),
                "prerequisites": ["Unit 1: Introduction to Relational Databases Language"],
                "learning_materials": [
                    {
                        "title": "MySQL Tutorial",
                        "url": "https://www.mysqltutorial.org/",
                        "type": "practice",
                    },
                    {
                        "title": "Oracle Academy — Database Curriculum",
                        "url": "https://academy.oracle.com/en/solutions-curriculum-database.html#db1-tab",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Unit 3: Introduction to NoSQL Database",
                "order": 3,
                "weightage": 20,
                "sessions": 10,
                "description": (
                    "3.1 NoSQL concepts, types, data modeling, SQL vs NoSQL; "
                    "3.2 MongoDB shell & client; 3.3 Basic CRUD operations, data types, arrays & embedded documents."
                ),
                "prerequisites": ["Unit 1: Introduction to Relational Databases Language"],
                "learning_materials": [
                    {
                        "title": "MongoDB Learn",
                        "url": "https://learn.mongodb.com/",
                        "type": "practice",
                    },
                    {
                        "title": "TutorialsPoint — MongoDB",
                        "url": "https://www.tutorialspoint.com/mongodb/index.htm",
                        "type": "article",
                    },
                ],
            },
            {
                "title": "Unit 4: Graph Database and Analytics",
                "order": 4,
                "weightage": 15,
                "sessions": 6,
                "description": (
                    "4.1–4.2 What & why Graph Databases; 4.3 Property Graphs & RDF Graphs; "
                    "4.4 Creating Graphs; 4.5 Querying Graphs; 4.6 Analyzing Graphs."
                ),
                "prerequisites": ["Unit 3: Introduction to NoSQL Database"],
                "learning_materials": [
                    {
                        "title": "Neo4j Graph Database",
                        "url": "https://neo4j.com/product/neo4j-graph-database/",
                        "type": "article",
                    },
                    {
                        "title": "Oracle Graph Databases",
                        "url": "https://www.oracle.com/in/database/graph/",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Unit 5: Time Series Database",
                "order": 5,
                "weightage": 15,
                "sessions": 6,
                "description": (
                    "5.1 What is a Time Series Database; 5.2 Importance; "
                    "5.3 Examples of time series data; 5.4 InfluxDB & Prometheus."
                ),
                "prerequisites": ["Unit 3: Introduction to NoSQL Database"],
                "learning_materials": [
                    {
                        "title": "InfluxData — Time Series Database",
                        "url": "https://www.influxdata.com/time-series-database/",
                        "type": "article",
                    },
                    {
                        "title": "Prometheus — Introduction",
                        "url": "https://prometheus.io/docs/introduction/overview/",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Unit 6: AI Search and Context in ADBMS",
                "order": 6,
                "weightage": None,
                "sessions": None,
                "description": (
                    "6.1 Model Context Protocol (MCP); 6.2 Retrieval-Augmented Generation (RAG), "
                    "Vector Databases, and Semantic Search."
                ),
                "prerequisites": [
                    "Unit 3: Introduction to NoSQL Database",
                    "Unit 4: Graph Database and Analytics",
                ],
                "learning_materials": [
                    {
                        "title": "DB-Engines — Time Series DBMS",
                        "url": "https://db-engines.com/en/article/Time+Series+DBMS",
                        "type": "article",
                    },
                ],
            },
        ],
    },
    {
        "name": "Network Technologies and Infrastructure Management (NTIM)",
        "code": "IT14",
        "description": (
            "MCA Sem I (IMCC Pune, PCC - 3 Credits): Networking basics, IPv4/IPv6, DHCP, NAT, "
            "ARP, routing, TCP/UDP, network devices, virtualization, troubleshooting, and AI in IT infrastructure."
        ),
        "difficulty": "intermediate",
        "topics": [
            {
                "title": "Unit 1: Networking Basics I",
                "order": 1,
                "weightage": 20,
                "sessions": 9,
                "description": (
                    "1.1 Network types, data transmission, bandwidth & throughput; 1.2 Network components; "
                    "1.3 Wireless & mobile networks; 1.4 Protocols, standards & models; "
                    "1.5 Network media types; 1.6 Access Layer — encapsulation & Ethernet frame."
                ),
                "prerequisites": [],
                "learning_materials": [
                    {
                        "title": "Network Academy",
                        "url": "https://www.networkacademy.io",
                        "type": "article",
                    },
                    {
                        "title": "Cisco NetAcad",
                        "url": "https://www.netacad.com/",
                        "type": "practice",
                    },
                ],
            },
            {
                "title": "Unit 2: Networking Basics II",
                "order": 2,
                "weightage": 25,
                "sessions": 12,
                "description": (
                    "2.1 IPv4 & IPv6 addressing & formats; 2.2 DHCPv4; 2.3 NAT; 2.4 ARP process; "
                    "2.5 Routing between networks; 2.6 TCP & UDP; 2.7 DNS, FTP, Email; "
                    "2.8 Network testing utilities."
                ),
                "prerequisites": ["Unit 1: Networking Basics I"],
                "learning_materials": [
                    {
                        "title": "NetworkLessons",
                        "url": "https://networklessons.com/",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Unit 3: Networking Devices",
                "order": 3,
                "weightage": 20,
                "sessions": 9,
                "description": (
                    "3.1 Network design; 3.2 Cloud & virtualization; 3.3 Number systems; "
                    "3.4 Ethernet switching."
                ),
                "prerequisites": ["Unit 2: Networking Basics II"],
                "learning_materials": [
                    {
                        "title": "Oracle Cloud Infrastructure Learning",
                        "url": "https://education.oracle.com/learn/oracle-cloud-infrastructure/pPillar_640",
                        "type": "video",
                    },
                ],
            },
            {
                "title": "Unit 4: Initial Configuration",
                "order": 4,
                "weightage": 15,
                "sessions": 7,
                "description": (
                    "4.1 IPv4 & IPv6 packets; 4.2 Address resolution; 4.3 DNS & DHCP services; "
                    "4.4 TCP communication process & ICMP."
                ),
                "prerequisites": ["Unit 3: Networking Devices"],
                "learning_materials": [
                    {
                        "title": "Network Academy",
                        "url": "https://www.networkacademy.io",
                        "type": "article",
                    },
                ],
            },
            {
                "title": "Unit 5: Network Addressing and Basic Troubleshooting",
                "order": 5,
                "weightage": 20,
                "sessions": 8,
                "description": (
                    "5.1 Physical layer cabling; 5.2 Topologies & MAC; 5.3 Routing tables; "
                    "5.4 GUA & LLA configuration; 5.5 Neighbour discovery; 5.6 Switches & routers; "
                    "Troubleshooting process."
                ),
                "prerequisites": ["Unit 4: Initial Configuration"],
                "learning_materials": [
                    {
                        "title": "Cisco Certifications",
                        "url": "https://www.cisco.com/c/en/us/training-events/training-certifications/certifications.html",
                        "type": "notes",
                    },
                ],
            },
            {
                "title": "Unit 6: Role of AI in Modern IT Infrastructure and Networking",
                "order": 6,
                "weightage": None,
                "sessions": None,
                "description": (
                    "6.1 AI technologies applied in network systems; 6.2 AI in network management; "
                    "6.3 Traffic analysis & optimization using AI; 6.4 AI for network security."
                ),
                "prerequisites": ["Unit 5: Network Addressing and Basic Troubleshooting"],
                "learning_materials": [
                    {
                        "title": "Red Hat RHCSA / RHOS",
                        "url": "https://www.redhat.com/en/services/certification/rhcsa-rhos",
                        "type": "notes",
                    },
                ],
            },
        ],
    },
]


def seed_mca_sem1():
    now = datetime.now(timezone.utc)

    # Soft-deactivate placeholder seed subjects (never delete records)
    deactivated = subjects_collection.update_many(
        {"code": {"$in": PLACEHOLDER_CODES}, "created_by": "seed_script", "is_active": True},
        {"$set": {"is_active": False}},
    )
    print(f"Placeholder subjects soft-deactivated: {deactivated.modified_count}")

    subjects_inserted = 0
    subjects_skipped = 0
    topics_inserted = 0
    topics_skipped = 0

    for subject_item in MCA_SEM1_SYLLABUS:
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
                    "semester": "MCA Sem I",
                    "created_by": "seed_mca_sem1",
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
                    "added_by": "seed_mca_sem1",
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
                    "weightage": topic_item["weightage"],
                    "sessions": topic_item["sessions"],
                    "prerequisite_topic_ids": prereq_ids,
                    "learning_materials": materials,
                    "created_by": "seed_mca_sem1",
                    "created_at": now,
                    "is_active": True,
                }
            )
            topic_id_by_title[topic_item["title"]] = res.inserted_id
            topics_inserted += 1

    print(f"MCA Sem I Subjects inserted: {subjects_inserted}, skipped: {subjects_skipped}")
    print(f"MCA Sem I Topics (Units) inserted: {topics_inserted}, skipped: {topics_skipped}")


if __name__ == "__main__":
    seed_mca_sem1()
