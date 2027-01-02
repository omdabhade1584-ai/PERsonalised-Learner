"""
Seed 3 syllabus-accurate MCQs for each of the 26 IMCC Pune MCA Sem I units (78 total).

Safety guarantees:
- Validates all questions before writing anything to MongoDB.
- Creates a unique compound index on (topic_id, question) for concurrency safety.
- Updates existing questions if options, answer, difficulty, or explanation changed
  (preserves created_at/created_by and deletes nothing).
- Supports `--dry-run` to validate without touching MongoDB.
"""

import sys
from datetime import datetime, timezone

from pymongo.errors import DuplicateKeyError

from database import (
    subjects_collection,
    topics_collection,
    topic_questions_collection,
)

ALLOWED_DIFFICULTIES = {"easy", "medium", "hard"}


QUESTION_BANK = {
    # ---------------- IT11: PYTHON PROGRAMMING ----------------
    ("IT11", "Unit 1: Introduction"): [
        {
            "question": "Which Python data type is immutable and ordered?",
            "difficulty": "easy",
            "options": ["List", "Dictionary", "Tuple", "Set"],
            "correct_option_index": 2,
            "explanation": "Tuples preserve order and cannot be modified after creation.",
        },
        {
            "question": "Which file method moves the file pointer to a specific byte position?",
            "difficulty": "medium",
            "options": ["readline()", "seek()", "tell()", "readlines()"],
            "correct_option_index": 1,
            "explanation": "seek(offset) repositions the file pointer to the given byte position.",
        },
        {
            "question": "What does `[x * 2 for x in range(3)]` evaluate to?",
            "difficulty": "easy",
            "options": ["[2, 4, 6]", "[0, 2, 4]", "[0, 1, 2]", "[0, 2, 4, 6]"],
            "correct_option_index": 1,
            "explanation": "range(3) produces 0, 1, 2; doubling each gives [0, 2, 4].",
        },
    ],
    ("IT11", "Unit 2: Object Oriented Programming"): [
        {
            "question": "Which method is automatically called when a new object is created in Python?",
            "difficulty": "easy",
            "options": ["__del__", "__str__", "__init__", "__new__"],
            "correct_option_index": 2,
            "explanation": "__init__ initializes the newly created instance attributes.",
        },
        {
            "question": "Which decorator defines a method that receives the class (`cls`) instead of `self`?",
            "difficulty": "medium",
            "options": ["@staticmethod", "@classmethod", "@property", "@abstractmethod"],
            "correct_option_index": 1,
            "explanation": "@classmethod passes the class itself as the first parameter (cls).",
        },
        {
            "question": "Which built-in function is used to invoke a parent class method inside a subclass?",
            "difficulty": "easy",
            "options": ["parent()", "base()", "super()", "this()"],
            "correct_option_index": 2,
            "explanation": "super() returns a proxy object to delegate calls to the parent class.",
        },
    ],
    ("IT11", "Unit 3: Python Functions, Modules & Packages"): [
        {
            "question": "Which keyword lets an inner function modify a variable in its enclosing (non-global) scope?",
            "difficulty": "medium",
            "options": ["global", "nonlocal", "outer", "static"],
            "correct_option_index": 1,
            "explanation": "nonlocal binds a variable to the nearest enclosing function scope.",
        },
        {
            "question": "Which keyword turns a Python function into a lazy generator?",
            "difficulty": "medium",
            "options": ["return", "async", "yield", "emit"],
            "correct_option_index": 2,
            "explanation": "yield pauses execution and returns values one at a time.",
        },
        {
            "question": "Which function applies a condition and keeps only elements returning True?",
            "difficulty": "easy",
            "options": ["map()", "reduce()", "filter()", "zip()"],
            "correct_option_index": 2,
            "explanation": "filter(func, iterable) yields items where func(item) is truthy.",
        },
    ],
    ("IT11", "Unit 4: Introduction to Python Libraries"): [
        {
            "question": "Which Pandas object represents a 2D labeled tabular structure?",
            "difficulty": "easy",
            "options": ["Series", "Array", "DataFrame", "Panel"],
            "correct_option_index": 2,
            "explanation": "A DataFrame stores rows and columns with labeled axes.",
        },
        {
            "question": "Which Pandas method removes rows containing missing (NaN) values?",
            "difficulty": "easy",
            "options": ["fillna()", "dropna()", "isna()", "replace()"],
            "correct_option_index": 1,
            "explanation": "dropna() drops missing entries along the specified axis.",
        },
        {
            "question": "Which Matplotlib plot is best for visualizing the distribution of a continuous variable?",
            "difficulty": "medium",
            "options": ["Pie chart", "Histogram", "Line plot", "Bar chart"],
            "correct_option_index": 1,
            "explanation": "Histograms group continuous values into bins to show frequency distribution.",
        },
    ],
    ("IT11", "Unit 5: Regular Expressions"): [
        {
            "question": "Which regex metacharacter matches zero or more repetitions of the preceding pattern?",
            "difficulty": "easy",
            "options": ["+", "?", "*", "^"],
            "correct_option_index": 2,
            "explanation": "* matches 0 or more occurrences of the preceding character/group.",
        },
        {
            "question": "Which regex assertion represents a positive lookahead?",
            "difficulty": "hard",
            "options": ["(?=abc)", "(?!abc)", "(?<=abc)", "(?<!abc)"],
            "correct_option_index": 0,
            "explanation": "(?=abc) succeeds if 'abc' immediately follows the current position.",
        },
        {
            "question": "Which Python `re` function searches anywhere in a string for the first match?",
            "difficulty": "easy",
            "options": ["re.match()", "re.fullmatch()", "re.search()", "re.split()"],
            "correct_option_index": 2,
            "explanation": "re.search() scans the entire string, unlike re.match() which checks only the start.",
        },
    ],
    ("IT11", "Unit 6: Exception Handling & Multithreading"): [
        {
            "question": "Which block always executes regardless of whether an exception occurred?",
            "difficulty": "easy",
            "options": ["try", "except", "else", "finally"],
            "correct_option_index": 3,
            "explanation": "The finally block runs unconditionally for cleanup tasks.",
        },
        {
            "question": "Which `threading.Thread` method waits until the thread completes execution?",
            "difficulty": "easy",
            "options": ["wait()", "sleep()", "join()", "stop()"],
            "correct_option_index": 2,
            "explanation": "thread.join() blocks the calling thread until the target thread terminates.",
        },
        {
            "question": "Which keyword is used to trigger an exception explicitly in Python?",
            "difficulty": "easy",
            "options": ["throw", "raise", "error", "except"],
            "correct_option_index": 1,
            "explanation": "raise manually raises a specified exception.",
        },
    ],
    ("IT11", "Unit 7: Using Databases in Python"): [
        {
            "question": "Which Python library is commonly used to connect Python applications with MongoDB?",
            "difficulty": "easy",
            "options": ["sqlite3", "psycopg2", "pymongo", "sqlalchemy"],
            "correct_option_index": 2,
            "explanation": "PyMongo is the official Python driver for MongoDB.",
        },
        {
            "question": "Which PyMongo method inserts a single document into a collection?",
            "difficulty": "easy",
            "options": ["add_one()", "insert_one()", "save_doc()", "push_one()"],
            "correct_option_index": 1,
            "explanation": "collection.insert_one(doc) adds one document to MongoDB.",
        },
        {
            "question": "Which MongoDB aggregation stage groups documents by a key and computes totals?",
            "difficulty": "medium",
            "options": ["$match", "$project", "$group", "$sort"],
            "correct_option_index": 2,
            "explanation": "$group aggregates documents using accumulators like $sum and $avg.",
        },
    ],
    ("IT11", "Unit 8: Enhancing AI Knowledge with Python"): [
        {
            "question": "Which preprocessing step rescales features to have mean 0 and standard deviation 1?",
            "difficulty": "medium",
            "options": ["Min-Max Scaling", "Standardization", "One-Hot Encoding", "Imputation"],
            "correct_option_index": 1,
            "explanation": "Standardization (z-score scaling) centers features at mean 0 with std 1.",
        },
        {
            "question": "What technique converts categorical text labels into binary indicator columns?",
            "difficulty": "easy",
            "options": ["Normalization", "PCA", "One-Hot Encoding", "Tokenization"],
            "correct_option_index": 2,
            "explanation": "One-hot encoding creates a binary column for each unique category.",
        },
        {
            "question": "Which class of Python libraries enables modern text and image generation workflows?",
            "difficulty": "easy",
            "options": ["Transformers & Diffusers", "Tkinter & Turtle", "Socket & Paramiko", "CSV & JSON"],
            "correct_option_index": 0,
            "explanation": "Hugging Face Transformers and Diffusers power LLM and image generation tasks.",
        },
    ],

    # ---------------- IT12: DATA STRUCTURE AND ALGORITHMS ----------------
    ("IT12", "Unit 1: Linked List"): [
        {
            "question": "In a doubly linked list, each node stores:",
            "difficulty": "easy",
            "options": [
                "Data and one next pointer",
                "Data, previous pointer, and next pointer",
                "Only data",
                "Data and index",
            ],
            "correct_option_index": 1,
            "explanation": "Doubly linked list nodes allow forward and backward traversal.",
        },
        {
            "question": "What distinguishes a circular linked list from a regular singly linked list?",
            "difficulty": "easy",
            "options": [
                "Every node has two pointers",
                "The last node points back to the head node",
                "Nodes are stored in contiguous memory",
                "It cannot store duplicates",
            ],
            "correct_option_index": 1,
            "explanation": "In a circular linked list, tail->next references head instead of NULL.",
        },
        {
            "question": "What is the time complexity of inserting at the beginning of a singly linked list?",
            "difficulty": "medium",
            "options": ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
            "correct_option_index": 0,
            "explanation": "Updating the new node's next pointer and head takes constant time O(1).",
        },
    ],
    ("IT12", "Unit 2: Stack and Queue"): [
        {
            "question": "Which principle does a Stack follow?",
            "difficulty": "easy",
            "options": ["FIFO", "LIFO", "Priority Order", "Random Access"],
            "correct_option_index": 1,
            "explanation": "Stack removes the most recently pushed item (Last-In, First-Out).",
        },
        {
            "question": "Which queue allows insertion and deletion at both ends?",
            "difficulty": "easy",
            "options": ["Simple Queue", "Priority Queue", "Deque (Double-Ended Queue)", "Stack"],
            "correct_option_index": 2,
            "explanation": "A deque supports push/pop operations at both front and rear.",
        },
        {
            "question": "Which data structure internally manages recursive function calls?",
            "difficulty": "medium",
            "options": ["Queue", "Call Stack", "Hash Table", "Graph"],
            "correct_option_index": 1,
            "explanation": "Each recursive call pushes a frame onto the call stack.",
        },
    ],
    ("IT12", "Unit 3: Tree"): [
        {
            "question": "What is the balance factor allowed for every node in an AVL tree?",
            "difficulty": "medium",
            "options": ["0 only", "-1, 0, or +1", "-2 to +2", "Any positive integer"],
            "correct_option_index": 1,
            "explanation": "AVL trees stay height-balanced with balance factor in {-1, 0, 1}.",
        },
        {
            "question": "Which traversal of a Binary Search Tree (BST) outputs elements in sorted ascending order?",
            "difficulty": "easy",
            "options": ["Preorder", "Inorder", "Postorder", "Level-order"],
            "correct_option_index": 1,
            "explanation": "Inorder traversal (Left, Root, Right) visits BST keys in ascending order.",
        },
        {
            "question": "Which tree is specifically designed for fast range min/max/sum queries with updates?",
            "difficulty": "medium",
            "options": ["BST", "Segment Tree", "Simple Binary Tree", "Skewed Tree"],
            "correct_option_index": 1,
            "explanation": "Segment trees answer range queries and point updates in O(log n).",
        },
    ],
    ("IT12", "Unit 4: Graph"): [
        {
            "question": "Which data structure is used by Breadth-First Search (BFS)?",
            "difficulty": "easy",
            "options": ["Stack", "Queue", "Heap", "Binary Tree"],
            "correct_option_index": 1,
            "explanation": "BFS explores vertices level by level using a FIFO queue.",
        },
        {
            "question": "Which graph representation uses O(V^2) space regardless of edge count?",
            "difficulty": "medium",
            "options": ["Adjacency List", "Adjacency Matrix", "Edge List", "Hash Map"],
            "correct_option_index": 1,
            "explanation": "An adjacency matrix stores a V × V grid for all vertex pairs.",
        },
        {
            "question": "Depth-First Search (DFS) relies on which traversal mechanism?",
            "difficulty": "easy",
            "options": ["Queue", "Stack / Recursion", "Priority Queue", "Array Sorting"],
            "correct_option_index": 1,
            "explanation": "DFS goes deep along a branch using recursion or an explicit stack.",
        },
    ],
    ("IT12", "Unit 5: Searching and Sorting"): [
        {
            "question": "What precondition must hold before applying Binary Search?",
            "difficulty": "easy",
            "options": [
                "No duplicates allowed",
                "The array must be sorted",
                "Array size must be even",
                "Must use a linked list",
            ],
            "correct_option_index": 1,
            "explanation": "Binary search halves the search space only when elements are sorted.",
        },
        {
            "question": "What is the worst-case time complexity of Merge Sort?",
            "difficulty": "medium",
            "options": ["O(n)", "O(n log n)", "O(n^2)", "O(log n)"],
            "correct_option_index": 1,
            "explanation": "Merge sort always divides into halves and merges in O(n), giving O(n log n).",
        },
        {
            "question": "In a Min-Heap, the smallest element is always located at:",
            "difficulty": "easy",
            "options": ["The rightmost leaf", "The root node", "The middle index", "Any leaf"],
            "correct_option_index": 1,
            "explanation": "In a min-heap, every parent key is smaller than or equal to its children.",
        },
    ],
    ("IT12", "Unit 6: AI-based Applications of Data Structures"): [
        {
            "question": "Which data structure is ideal for backtracking search in AI algorithms?",
            "difficulty": "easy",
            "options": ["Queue", "Stack", "Linked List", "Segment Tree"],
            "correct_option_index": 1,
            "explanation": "Backtracking naturally reverses recent decisions using a LIFO stack.",
        },
        {
            "question": "Which data structure powers pathfinding maps and knowledge networks in AI?",
            "difficulty": "easy",
            "options": ["Graph", "Stack", "Circular Queue", "Deque"],
            "correct_option_index": 0,
            "explanation": "Graphs represent states/locations as nodes and transitions/routes as edges.",
        },
        {
            "question": "Why are Hash Tables preferred for fast feature/cache lookup in AI pipelines?",
            "difficulty": "medium",
            "options": [
                "O(1) average lookup time",
                "Sorted storage by default",
                "Minimal memory compared to pointers",
                "Guaranteed O(log n) worst-case",
            ],
            "correct_option_index": 0,
            "explanation": "Hashing provides average constant-time O(1) retrieval by key.",
        },
    ],

    # ---------------- IT13: ADVANCED DBMS ----------------
    ("IT13", "Unit 1: Introduction to Relational Databases Language"): [
        {
            "question": "In ACID properties, what does 'I' stand for?",
            "difficulty": "easy",
            "options": ["Integrity", "Isolation", "Indexing", "Inheritance"],
            "correct_option_index": 1,
            "explanation": "Isolation ensures concurrent transactions do not interfere with each other.",
        },
        {
            "question": "A relation is in 2NF if it is in 1NF and has no:",
            "difficulty": "medium",
            "options": [
                "Transitive dependency",
                "Partial functional dependency",
                "Primary key",
                "Foreign key",
            ],
            "correct_option_index": 1,
            "explanation": "2NF removes partial dependencies on part of a composite primary key.",
        },
        {
            "question": "In an ER diagram, what shape commonly represents a relationship?",
            "difficulty": "easy",
            "options": ["Rectangle", "Oval", "Diamond", "Triangle"],
            "correct_option_index": 2,
            "explanation": "Diamonds depict relationships between entities in standard ER notation.",
        },
    ],
    ("IT13", "Unit 2: Structured Query Language"): [
        {
            "question": "Which SQL command category includes COMMIT, ROLLBACK, and SAVEPOINT?",
            "difficulty": "easy",
            "options": ["DDL", "DML", "TCL", "DCL"],
            "correct_option_index": 2,
            "explanation": "TCL (Transaction Control Language) manages transaction boundaries.",
        },
        {
            "question": "Which constraint ensures a column references a valid key in another table?",
            "difficulty": "easy",
            "options": ["CHECK", "UNIQUE", "FOREIGN KEY", "NOT NULL"],
            "correct_option_index": 2,
            "explanation": "FOREIGN KEY enforces referential integrity across tables.",
        },
        {
            "question": "Which clause filters grouped rows after applying aggregate functions like SUM or COUNT?",
            "difficulty": "medium",
            "options": ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
            "correct_option_index": 1,
            "explanation": "HAVING filters groups created by GROUP BY, while WHERE filters rows beforehand.",
        },
    ],
    ("IT13", "Unit 3: Introduction to NoSQL Database"): [
        {
            "question": "What format does MongoDB primarily use to store documents?",
            "difficulty": "easy",
            "options": ["XML", "BSON (Binary JSON)", "CSV", "YAML"],
            "correct_option_index": 1,
            "explanation": "MongoDB stores documents in Binary JSON (BSON) for richer data types.",
        },
        {
            "question": "In MongoDB, a SQL table corresponds to a:",
            "difficulty": "easy",
            "options": ["Document", "Collection", "Field", "Index"],
            "correct_option_index": 1,
            "explanation": "Collections group related documents, analogous to relational tables.",
        },
        {
            "question": "Which MongoDB shell command retrieves matching documents from a collection?",
            "difficulty": "easy",
            "options": ["select()", "find()", "get()", "fetch()"],
            "correct_option_index": 1,
            "explanation": "db.collection.find(query) returns documents matching the filter.",
        },
    ],
    ("IT13", "Unit 4: Graph Database and Analytics"): [
        {
            "question": "In a Property Graph model, data is stored as:",
            "difficulty": "easy",
            "options": [
                "Rows and columns",
                "Nodes, relationships (edges), and properties",
                "Key-value strings only",
                "Time-indexed arrays",
            ],
            "correct_option_index": 1,
            "explanation": "Property graphs attach key-value attributes to both nodes and relationships.",
        },
        {
            "question": "Which use case benefits most from a Graph Database like Neo4j?",
            "difficulty": "medium",
            "options": [
                "High-frequency CPU telemetry",
                "Social network recommendations and fraud rings",
                "Static HTML file archiving",
                "Simple spreadsheet totals",
            ],
            "correct_option_index": 1,
            "explanation": "Graph databases excel at deeply connected multi-hop relationship queries.",
        },
        {
            "question": "RDF graphs represent facts using:",
            "difficulty": "medium",
            "options": [
                "Subject-Predicate-Object triples",
                "2D matrices",
                "Fixed SQL views",
                "Log files",
            ],
            "correct_option_index": 0,
            "explanation": "RDF models semantic knowledge as (subject, predicate, object) triples.",
        },
    ],
    ("IT13", "Unit 5: Time Series Database"): [
        {
            "question": "Which pair are well-known Time Series Databases?",
            "difficulty": "easy",
            "options": [
                "InfluxDB and Prometheus",
                "MySQL and Oracle",
                "Neo4j and RDF4J",
                "SQLite and Access",
            ],
            "correct_option_index": 0,
            "explanation": "InfluxDB and Prometheus are purpose-built for timestamped metrics data.",
        },
        {
            "question": "What is the primary indexing axis in a Time Series Database?",
            "difficulty": "easy",
            "options": ["Alphabetical name", "Timestamp", "Random UUID", "File size"],
            "correct_option_index": 1,
            "explanation": "Every measurement is stored and queried sequentially by timestamp.",
        },
        {
            "question": "Which data type is a classic example of time series data?",
            "difficulty": "easy",
            "options": [
                "Passport number",
                "Server CPU usage recorded every 5 seconds",
                "Book title",
                "Employee gender",
            ],
            "correct_option_index": 1,
            "explanation": "Repeated sensor or monitoring measurements over time form time series.",
        },
    ],
    ("IT13", "Unit 6: AI Search and Context in ADBMS"): [
        {
            "question": "What does RAG stand for in modern AI database architectures?",
            "difficulty": "easy",
            "options": [
                "Relational Access Graph",
                "Retrieval-Augmented Generation",
                "Random Attribute Grouping",
                "Remote API Gateway",
            ],
            "correct_option_index": 1,
            "explanation": "RAG retrieves relevant context from a database before generating an AI response.",
        },
        {
            "question": "Which database type enables fast semantic similarity search using embeddings?",
            "difficulty": "medium",
            "options": ["Vector Database", "Flat CSV File", "Relational View", "Log Store"],
            "correct_option_index": 0,
            "explanation": "Vector databases index numerical embeddings for nearest-neighbor semantic search.",
        },
        {
            "question": "What is the primary goal of Model Context Protocol (MCP)?",
            "difficulty": "medium",
            "options": [
                "Standardize how AI models connect to external tools and data sources",
                "Replace TCP/IP routing",
                "Compress PNG images",
                "Compile Python bytecode",
            ],
            "correct_option_index": 0,
            "explanation": "MCP provides a standard interface for LLMs to access tools and live context.",
        },
    ],

    # ---------------- IT14: NTIM ----------------
    ("IT14", "Unit 1: Networking Basics I"): [
        {
            "question": "What does bandwidth measure in a computer network?",
            "difficulty": "easy",
            "options": [
                "Maximum theoretical data capacity of a link",
                "Physical cable length",
                "Number of routers",
                "IP address version",
            ],
            "correct_option_index": 0,
            "explanation": "Bandwidth is the maximum rate at which data can theoretically travel.",
        },
        {
            "question": "Which layer encapsulates data into Ethernet frames for local delivery?",
            "difficulty": "medium",
            "options": ["Application Layer", "Data Link / Access Layer", "Presentation Layer", "Session Layer"],
            "correct_option_index": 1,
            "explanation": "Ethernet framing and MAC addressing happen at the Data Link (Access) layer.",
        },
        {
            "question": "Which metric represents the actual amount of data successfully delivered over a period?",
            "difficulty": "easy",
            "options": ["Latency", "Throughput", "Frequency", "Attenuation"],
            "correct_option_index": 1,
            "explanation": "Throughput measures real achieved transfer rate, often lower than bandwidth.",
        },
    ],
    ("IT14", "Unit 2: Networking Basics II"): [
        {
            "question": "How many bits are in an IPv4 address versus an IPv6 address?",
            "difficulty": "easy",
            "options": ["16 vs 64", "32 vs 128", "64 vs 128", "32 vs 64"],
            "correct_option_index": 1,
            "explanation": "IPv4 uses 32-bit addresses while IPv6 uses 128-bit addresses.",
        },
        {
            "question": "Which protocol maps a known IPv4 address to its corresponding MAC address?",
            "difficulty": "easy",
            "options": ["DNS", "DHCP", "ARP", "FTP"],
            "correct_option_index": 2,
            "explanation": "Address Resolution Protocol (ARP) resolves IPv4 addresses to MAC addresses.",
        },
        {
            "question": "Which transport protocol is connection-oriented and guarantees reliable delivery?",
            "difficulty": "easy",
            "options": ["UDP", "TCP", "ICMP", "ARP"],
            "correct_option_index": 1,
            "explanation": "TCP uses handshakes, sequencing, and acknowledgments for reliability.",
        },
    ],
    ("IT14", "Unit 3: Networking Devices"): [
        {
            "question": "Which device forwards Ethernet frames inside a LAN based on MAC addresses?",
            "difficulty": "easy",
            "options": ["Switch", "Modem", "Repeater", "Firewall only"],
            "correct_option_index": 0,
            "explanation": "Switches maintain a MAC address table to forward frames selectively.",
        },
        {
            "question": "Which number system is commonly used to write IPv6 addresses compactly?",
            "difficulty": "easy",
            "options": ["Binary", "Octal", "Hexadecimal", "Decimal"],
            "correct_option_index": 2,
            "explanation": "IPv6 addresses are written as eight groups of hexadecimal digits.",
        },
        {
            "question": "Virtualization allows a single physical server to run:",
            "difficulty": "easy",
            "options": [
                "Only one OS",
                "Multiple isolated virtual machines",
                "No operating systems",
                "Only static files",
            ],
            "correct_option_index": 1,
            "explanation": "A hypervisor abstracts hardware so multiple VMs share one host.",
        },
    ],
    ("IT14", "Unit 4: Initial Configuration"): [
        {
            "question": "Which protocol is used by `ping` to test reachability and round-trip time?",
            "difficulty": "easy",
            "options": ["HTTP", "ICMP", "SMTP", "FTP"],
            "correct_option_index": 1,
            "explanation": "ping sends ICMP Echo Request messages and waits for Echo Replies.",
        },
        {
            "question": "Which service automatically assigns IP addresses, subnet masks, and gateways to clients?",
            "difficulty": "easy",
            "options": ["DNS", "DHCP", "SSH", "NTP"],
            "correct_option_index": 1,
            "explanation": "DHCP dynamically leases IP configuration parameters to network hosts.",
        },
        {
            "question": "What does the TCP three-way handshake consist of?",
            "difficulty": "medium",
            "options": [
                "SYN → SYN-ACK → ACK",
                "GET → POST → OK",
                "FIN → RST → ACK",
                "REQ → RES → END",
            ],
            "correct_option_index": 0,
            "explanation": "TCP establishes connections using SYN, SYN-ACK, and ACK packets.",
        },
    ],
    ("IT14", "Unit 5: Network Addressing and Basic Troubleshooting"): [
        {
            "question": "In IPv6, what does LLA stand for?",
            "difficulty": "medium",
            "options": [
                "Link-Local Address",
                "Large LAN Access",
                "Logical Loop Address",
                "Local Link Adapter",
            ],
            "correct_option_index": 0,
            "explanation": "Link-Local Addresses (fe80::/10) are used for communication on a single link.",
        },
        {
            "question": "Which IPv6 mechanism replaces IPv4 ARP to discover neighboring hosts and routers?",
            "difficulty": "medium",
            "options": ["NAT", "Neighbour Discovery Protocol (NDP)", "RIP", "Telnet"],
            "correct_option_index": 1,
            "explanation": "IPv6 uses ICMPv6-based Neighbour Discovery Protocol (NDP).",
        },
        {
            "question": "What do routers consult to determine the best path to forward a packet?",
            "difficulty": "easy",
            "options": ["MAC Table", "Routing Table", "DNS Cache", "Cookie Store"],
            "correct_option_index": 1,
            "explanation": "Routers match destination IPs against prefixes in their routing table.",
        },
    ],
    ("IT14", "Unit 6: Role of AI in Modern IT Infrastructure and Networking"): [
        {
            "question": "How is AI primarily applied in modern network security?",
            "difficulty": "easy",
            "options": [
                "Detecting anomalous traffic and intrusions in real time",
                "Replacing fiber optic cables",
                "Increasing cable resistance",
                "Removing IP addresses",
            ],
            "correct_option_index": 0,
            "explanation": "ML models baseline normal traffic and flag suspicious deviations quickly.",
        },
        {
            "question": "AI-driven traffic optimization helps networks by:",
            "difficulty": "medium",
            "options": [
                "Predicting congestion and dynamically balancing load",
                "Disabling encryption",
                "Forcing half-duplex links",
                "Deleting routing tables",
            ],
            "correct_option_index": 0,
            "explanation": "Predictive analytics helps reroute traffic before bottlenecks occur.",
        },
        {
            "question": "What is AIOps in network management?",
            "difficulty": "medium",
            "options": [
                "Using AI/ML to automate monitoring, root-cause analysis, and remediation",
                "Manual CLI scripting",
                "A new cabling standard",
                "Static DNS hosting",
            ],
            "correct_option_index": 0,
            "explanation": "AIOps combines telemetry with AI to automate IT/network operations.",
        },
    ],
}


def validate_question(code: str, topic_title: str, idx: int, q: dict) -> list[str]:
    """Validate a single question dict before any database write."""
    errors = []
    label = f"{code} | {topic_title} | Q#{idx + 1}"

    question_text = q.get("question")
    if not isinstance(question_text, str) or not question_text.strip():
        errors.append(f"{label}: question text must be a non-empty string")

    options = q.get("options")
    if not isinstance(options, list) or len(options) != 4:
        errors.append(f"{label}: options must contain exactly 4 items")
    elif any(not isinstance(opt, str) or not opt.strip() for opt in options):
        errors.append(f"{label}: every option must be a non-empty string")

    correct_idx = q.get("correct_option_index")
    if isinstance(correct_idx, bool) or not isinstance(correct_idx, int) or not (0 <= correct_idx <= 3):
        errors.append(f"{label}: correct_option_index must be an integer between 0 and 3")

    difficulty = q.get("difficulty")
    if difficulty not in ALLOWED_DIFFICULTIES:
        errors.append(f"{label}: difficulty must be one of {sorted(ALLOWED_DIFFICULTIES)}")

    explanation = q.get("explanation")
    if not isinstance(explanation, str) or not explanation.strip():
        errors.append(f"{label}: explanation must be a non-empty string")

    return errors


def validate_question_bank() -> tuple[int, list[str]]:
    """Validate every question in QUESTION_BANK prior to DB execution."""
    total = 0
    all_errors = []
    seen_per_topic: dict[tuple[str, str], set[str]] = {}

    for (code, topic_title), questions in QUESTION_BANK.items():
        seen = seen_per_topic.setdefault((code, topic_title), set())
        for idx, q in enumerate(questions):
            total += 1
            all_errors.extend(validate_question(code, topic_title, idx, q))
            text = q.get("question", "").strip() if isinstance(q.get("question"), str) else ""
            if text:
                if text in seen:
                    all_errors.append(
                        f"{code} | {topic_title} | Q#{idx + 1}: duplicate question text in QUESTION_BANK"
                    )
                seen.add(text)

    return total, all_errors


def ensure_unique_index():
    """Create concurrency-safe unique compound index on (topic_id, question)."""
    topic_questions_collection.create_index(
        [("topic_id", 1), ("question", 1)],
        unique=True,
        name="uniq_topic_question",
    )


def seed_topic_questions(dry_run: bool = False):
    total_questions, validation_errors = validate_question_bank()
    if validation_errors:
        print(f"[ERROR] Validation failed ({len(validation_errors)} issue(s)). No DB changes made:")
        for err in validation_errors:
            print(f"  - {err}")
        sys.exit(1)

    print(f"Validation passed: {total_questions} question(s) checked.")
    if dry_run:
        print("Dry run complete — no database writes performed.")
        return

    ensure_unique_index()
    print("Unique index verified: uniq_topic_question (topic_id, question)")

    now = datetime.now(timezone.utc)
    inserted = 0
    updated = 0
    unchanged = 0
    missing_topics = 0

    subject_by_code = {
        s["code"]: s for s in subjects_collection.find({"is_active": True})
    }

    for (code, topic_title), questions in QUESTION_BANK.items():
        subject = subject_by_code.get(code)
        if not subject:
            print(f"[WARN] Active subject not found for code: {code}")
            missing_topics += len(questions)
            continue

        topic = topics_collection.find_one(
            {
                "subject_id": subject["_id"],
                "title": topic_title,
                "is_active": True,
            }
        )
        if not topic:
            print(f"[WARN] Active topic not found: {code} -> {topic_title}")
            missing_topics += len(questions)
            continue

        for q in questions:
            normalized_question = q["question"].strip()
            normalized_options = [opt.strip() for opt in q["options"]]
            normalized_explanation = q["explanation"].strip()

            filter_doc = {
                "topic_id": topic["_id"],
                "question": normalized_question,
            }
            desired_fields = {
                "subject_id": subject["_id"],
                "difficulty": q["difficulty"],
                "options": normalized_options,
                "correct_option_index": q["correct_option_index"],
                "explanation": normalized_explanation,
                "is_active": True,
            }

            existing = topic_questions_collection.find_one(filter_doc)
            if existing:
                needs_update = any(
                    existing.get(k) != v for k, v in desired_fields.items()
                )
                if needs_update:
                    topic_questions_collection.update_one(
                        {"_id": existing["_id"]},
                        {"$set": {**desired_fields, "updated_at": now}},
                    )
                    updated += 1
                else:
                    unchanged += 1
                continue

            try:
                topic_questions_collection.insert_one(
                    {
                        **filter_doc,
                        **desired_fields,
                        "created_by": "seed_topic_questions",
                        "created_at": now,
                    }
                )
                inserted += 1
            except DuplicateKeyError:
                # Concurrent run inserted this question first; apply safe update
                topic_questions_collection.update_one(
                    filter_doc,
                    {"$set": {**desired_fields, "updated_at": now}},
                )
                updated += 1

    print(f"Topic questions inserted: {inserted}")
    print(f"Topic questions updated: {updated}")
    print(f"Topic questions unchanged: {unchanged}")
    if missing_topics:
        print(f"Questions skipped due to missing subject/topic: {missing_topics}")


if __name__ == "__main__":
    seed_topic_questions(dry_run="--dry-run" in sys.argv)
