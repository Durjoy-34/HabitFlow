# HabitFlow — Database-Driven Habit Management System

A full-stack, database-driven habit tracking and management web application built with **FastAPI** (Python asynchronous backend), **SQLAlchemy 2.0 ORM**, **MySQL / SQLite Relational Database**, and a clean, modern **JavaScript/React Single-Page Application (SPA)** frontend.

---

## 🌟 Key Database & Project Features

* **Database-Driven Architecture**: 100% relational storage backed by SQLAlchemy 2.0 with primary keys, foreign key constraints (`ON DELETE CASCADE`), unique constraints, and indices.
* **Real CRUD Operations**:
  - **Create**: User registration, habit definitions with categories, check-in logs, and friend requests.
  - **Read**: Live habit checklists, user profiles, relational contribution heatmaps, SQL analytics, friends list, and DBMS table explorer.
  - **Update**: Profile attributes, habit configurations, check-in completions, and friend request acceptances.
  - **Delete**: Permanent habit deletions (cascading logs) and unfriend operations.
* **SQL Aggregation & Analytics**:
  - Real-time SQL metrics (`COUNT`, `GROUP BY`, `JOIN`, `ORDER BY`).
  - Past 7 days completion trends generated from `habit_logs` grouped by `log_date`.
  - Most active habit identification via relational `JOIN` and aggregation.
* **Relational Contribution Heatmap**:
  - Database-driven 365-day activity intensity computed from check-in logs grouped by date.
* **Bilateral Friend Request Flow (Fixed & Synced)**:
  - Database-persisted friend requests across different user accounts with incoming request notifications and acceptance handling.
* **DBMS Relational Records Explorer**:
  - In-app live query explorer displaying relational tuples from `habit_logs JOIN habits JOIN users` with Primary Key and Foreign Key indicators.
* **Gamification & Consistency Streaks**:
  - Automated streak calculation, XP point rewards, level scaling, and badge achievements.
* **Clean Academic Light UI Design**:
  - Bright, clean, modern university-friendly interface with clear contrast and responsive layout.

---

## 🏗 Project Architecture

```
HabitFlow/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── deps.py             # Shared dependencies & JWT auth
│   │   │   └── v1/                 # REST API Endpoints
│   │   │       ├── auth.py         # Registration & Login endpoints
│   │   │       ├── friends.py      # Relational friend requests & feeds
│   │   │       ├── habits.py       # Habit CRUD, analytics & DB records
│   │   │       ├── leaderboard.py  # Global & friends SQL rankings
│   │   │       ├── notifications.py# Real-time user notifications
│   │   │       ├── rewards.py      # Badges & reward store
│   │   │       └── users.py        # Profile & user search
│   │   │
│   │   ├── core/                   # Infrastructure & Configuration
│   │   │   ├── config.py           # Settings & environment variables
│   │   │   ├── database.py         # Async engine & sessionmaker (SQLite / MySQL)
│   │   │   └── security.py         # Passlib bcrypt & JWT token handling
│   │   │
│   │   ├── models/                 # SQLAlchemy Relational Models
│   │   │   └── models.py           # users, categories, habits, habit_logs, friendships...
│   │   │
│   │   ├── schemas/                # Pydantic Schemas & DTOs
│   │   │   └── schemas.py          # Validation models & analytics DTOs
│   │   │
│   │   ├── services/               # Core Business Logic Engines
│   │   │   ├── badge_service.py    # Badge unlock criteria evaluator
│   │   │   ├── points_engine.py    # XP and Level mathematical scaling
│   │   │   ├── seed_service.py     # Default categories, badges & rewards seeder
│   │   │   └── streak_engine.py    # Streak calculation engine
│   │   │
│   │   └── main.py                 # FastAPI application & static server
│   │
│   └── tests/
│       ├── conftest.py             # Pytest configuration
│       └── test_api.py             # Automated API & database test suite
│
├── frontend/
│   ├── css/
│   │   └── styles.css              # Academic light design system & theme tokens
│   ├── js/
│   │   ├── api.js                  # Centralized REST API client
│   │   ├── storage.js              # Avatar caching & local utilities
│   │   ├── app.js                  # Complete React SPA orchestrator & views
│   │   ├── pages/                  # Modular Page Components
│   │   └── components/             # Reusable UI components & modals
│   └── index.html                  # HTML entry point
│
├── DBMS_DOCUMENTATION.md           # Comprehensive University DBMS Presentation Guide
├── requirements.txt                # Python backend dependencies
└── run.py                          # Unified server launcher script
```

---

## 🚀 Quick Start & Installation

### 1. Requirements
* Python 3.10+
* Modern Web Browser (Chrome, Edge, Firefox)

### 2. Setup Environment & Install Dependencies
```bash
cd HabitFlow-main
python -m pip install -r requirements.txt
```

### 3. Start HabitFlow Server
```bash
python run.py
```
* **Application URL**: `http://127.0.0.1:8001`
* **Swagger API Documentation**: `http://127.0.0.1:8001/docs`

### 4. Run Automated Database Tests
```bash
cd backend
python -m pytest
```

---

## 📖 University DBMS Documentation
For the complete university submission covering:
- Relational Database Overview & ACID principles
- Full Mermaid Entity-Relationship (ER) Diagram
- Relational Schemas & Foreign Key Constraints
- 1NF, 2NF, and 3NF Normalization Proofs
- SQL Queries (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `JOIN`, `GROUP BY`, `COUNT`)
- Database-driven Heatmap Pipeline

See the dedicated documentation file: [DBMS_DOCUMENTATION.md](file:///c:/Users/ishma/Downloads/HabitFlow-main/HabitFlow-main/DBMS_DOCUMENTATION.md).
