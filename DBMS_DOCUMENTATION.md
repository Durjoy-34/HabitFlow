# HabitFlow — Database-Driven Habit Management System
## Comprehensive University DBMS Project Documentation & Presentation Guide

---

## 1. Database Overview & Architecture

### 1.1 Project Title & Characterization
**HabitFlow** is a database-driven, full-stack habit tracking and social gamification system designed to demonstrate core **Relational Database Management System (RDBMS)** concepts in modern web architecture.

```
+-------------------------------------------------------------------------+
|                              FRONTEND TIER                              |
|   React 18 SPA (State Management, Chart.js Visualizations, Activity UI)  |
+-------------------------------------------------------------------------+
                                    |
                            HTTP / REST APIs
                                    |
                                    v
+-------------------------------------------------------------------------+
|                              BACKEND TIER                               |
|   FastAPI REST API Engine + Async Business Services + Security Layer    |
+-------------------------------------------------------------------------+
                                    |
                     SQLAlchemy 2.0 Async ORM / SQL Engine
                                    |
                                    v
+-------------------------------------------------------------------------+
|                            DATABASE LAYER                               |
|       Relational DBMS (MySQL / SQLite with Foreign Keys & ACID)          |
+-------------------------------------------------------------------------+
```

### 1.2 Why HabitFlow Uses a Relational Database
Habit tracking involves strict transactional consistency, relational constraints, multi-table aggregations, and user isolation. A Relational Database Management System (RDBMS) is the optimal choice for the following reasons:

1. **ACID Compliance**:
   - **Atomicity**: When a user completes a habit check-in, the system inserts a `habit_logs` tuple, increments streak counts in `habits`, adds XP points in `users`, and checks badge triggers in `user_badges`. All these mutations succeed or fail together as a single atomic transaction.
   - **Consistency**: Unique constraints (e.g., `uix_habit_log_date`, `uix_requester_addressee`) prevent duplicate check-ins on the same calendar day and duplicate friend request entries.
   - **Isolation**: Concurrent check-ins and friend requests from multiple users operate in isolated database transactions.
   - **Durability**: Committed check-ins and streaks persist reliably on non-volatile storage.

2. **Referential Integrity & Cascading Operations**:
   - Foreign Keys (`user_id`, `habit_id`, `category_id`, `badge_id`, `reward_id`) ensure child records cannot exist without valid parent rows.
   - `ON DELETE CASCADE` guarantees that deleting a user or a habit cleanly purges child logs without leaving orphaned data records.

3. **Complex Aggregations & Analytics**:
   - Relational SQL operations (`JOIN`, `GROUP BY`, `COUNT`, `SUM`, `ORDER BY`) allow the engine to compute real-time statistics (e.g., weekly completion trends, intensity heatmaps, global rankings, and most active habits) directly within the database engine.

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ HABITS : "creates (1:N)"
    USERS ||--o{ HABIT_LOGS : "logs (1:N)"
    USERS ||--o{ FRIENDSHIPS : "sends_or_receives (1:N)"
    USERS ||--o{ USER_BADGES : "earns (1:N)"
    USERS ||--o{ USER_REWARDS : "redeems (1:N)"
    USERS ||--o{ NOTIFICATIONS : "receives (1:N)"
    CATEGORIES ||--o{ HABITS : "classifies (1:N)"
    HABITS ||--o{ HABIT_LOGS : "generates (1:N)"
    BADGES ||--o{ USER_BADGES : "awarded_in (1:N)"
    REWARDS ||--o{ USER_REWARDS : "purchased_in (1:N)"

    USERS {
        int id PK "Auto Increment"
        string username "Unique, Indexed"
        string email "Unique, Indexed"
        string password_hash
        string display_name
        string avatar_url
        string bio
        string timezone
        string privacy
        int total_points "Indexed"
        int level
        int current_streak
        int longest_streak
        datetime created_at
        datetime updated_at
    }

    CATEGORIES {
        int id PK "Auto Increment"
        string name "Unique"
        string slug "Unique, Indexed"
        string icon
        string color
        string description
    }

    HABITS {
        int id PK "Auto Increment"
        int user_id FK "References users.id ON DELETE CASCADE"
        int category_id FK "References categories.id ON DELETE SET NULL"
        string title
        string icon
        string category
        string frequency_type
        json frequency_config
        int target_count
        string color
        time reminder_time
        boolean is_archived
        int current_streak
        int longest_streak
        datetime created_at
    }

    HABIT_LOGS {
        int id PK "Auto Increment"
        int habit_id FK "References habits.id ON DELETE CASCADE"
        int user_id FK "References users.id ON DELETE CASCADE"
        date log_date "Indexed"
        int progress_count
        boolean is_completed
        int points_earned
    }

    FRIENDSHIPS {
        int id PK "Auto Increment"
        int requester_id FK "References users.id ON DELETE CASCADE"
        int addressee_id FK "References users.id ON DELETE CASCADE"
        string status "pending | accepted | rejected"
        datetime created_at
    }

    BADGES {
        int id PK "Auto Increment"
        string name
        string description
        string icon_url
        json criteria
    }

    USER_BADGES {
        int id PK "Auto Increment"
        int user_id FK "References users.id ON DELETE CASCADE"
        int badge_id FK "References badges.id ON DELETE CASCADE"
        datetime earned_at
    }

    REWARDS {
        int id PK "Auto Increment"
        string name
        string description
        int cost_points
        string type "cosmetic | streak_freeze | theme"
        string image_url
    }

    USER_REWARDS {
        int id PK "Auto Increment"
        int user_id FK "References users.id ON DELETE CASCADE"
        int reward_id FK "References rewards.id ON DELETE CASCADE"
        datetime redeemed_at
    }

    NOTIFICATIONS {
        int id PK "Auto Increment"
        int user_id FK "References users.id ON DELETE CASCADE"
        string type
        json payload
        boolean is_read
        datetime created_at
    }
```

---

## 3. Relational Schema & Table Specifications

| Table Name | Description | Primary Key (PK) | Foreign Keys (FK) | Unique Constraints / Indices |
| :--- | :--- | :--- | :--- | :--- |
| **`users`** | Registered user accounts, gamification state, profile attributes | `id` (INT Auto Increment) | None | `username` (UNIQUE), `email` (UNIQUE), `total_points` (INDEX) |
| **`categories`** | Normalized habit taxonomy | `id` (INT Auto Increment) | None | `name` (UNIQUE), `slug` (UNIQUE, INDEX) |
| **`habits`** | Daily/weekly habit definitions | `id` (INT Auto Increment) | `user_id` &rarr; `users(id)`, `category_id` &rarr; `categories(id)` | `idx_habits_user_id` |
| **`habit_logs`** | Daily completion tuples | `id` (INT Auto Increment) | `habit_id` &rarr; `habits(id)`, `user_id` &rarr; `users(id)` | `uix_habit_log_date` (`habit_id`, `log_date`), `idx_habit_logs_user_date` |
| **`friendships`** | Social relationships between users | `id` (INT Auto Increment) | `requester_id` &rarr; `users(id)`, `addressee_id` &rarr; `users(id)` | `uix_requester_addressee` (`requester_id`, `addressee_id`), Indices on status |
| **`badges`** | Catalog of achievement milestones | `id` (INT Auto Increment) | None | None |
| **`user_badges`** | Associative table for earned badges | `id` (INT Auto Increment) | `user_id` &rarr; `users(id)`, `badge_id` &rarr; `badges(id)` | `uix_user_badge` (`user_id`, `badge_id`) |
| **`rewards`** | Catalog of redeemable store perks | `id` (INT Auto Increment) | None | None |
| **`user_rewards`** | Associative table for inventory items | `id` (INT Auto Increment) | `user_id` &rarr; `users(id)`, `reward_id` &rarr; `rewards(id)` | `idx_user_rewards_user_id` |
| **`notifications`** | System alerts & social triggers | `id` (INT Auto Increment) | `user_id` &rarr; `users(id)` | `idx_notifications_user_id` |

---

## 4. Database Normalization Analysis (1NF, 2NF, 3NF)

### 4.1 First Normal Form (1NF)
- **Rule**: Every column must contain atomic (indivisible) values, each record must be unique, and no repeating groups exist.
- **Application**:
  - All attributes in `users`, `categories`, `habits`, `habit_logs`, and `friendships` contain atomic scalar types (`VARCHAR`, `INT`, `DATE`, `DATETIME`, `BOOLEAN`).
  - Each tuple is uniquely identifiable by its surrogate Primary Key (`id`).
  - No comma-separated or repeating columns (e.g., instead of storing multiple check-in dates in a single user row, separate atomic rows are inserted into `habit_logs`).

### 4.2 Second Normal Form (2NF)
- **Rule**: Table must be in 1NF and all non-key attributes must be fully functionally dependent on the entire Primary Key (no partial dependencies on composite keys).
- **Application**:
  - Each table uses a single-attribute surrogate Primary Key (`id`).
  - Associative tables such as `user_badges` (`user_id`, `badge_id`), `user_rewards` (`user_id`, `reward_id`), and `friendships` (`requester_id`, `addressee_id`) use a surrogate integer PK `id` with composite unique constraints.
  - Every non-key attribute (e.g., `progress_count`, `points_earned`, `earned_at`, `redeemed_at`) depends directly and entirely on the respective Primary Key.

### 4.3 Third Normal Form (3NF)
- **Rule**: Table must be in 2NF and contain no transitive dependencies (non-key attributes must depend *only* on the Primary Key, and not on other non-key attributes: $X \rightarrow Y$ implies $X$ is a superkey).
- **Application**:
  - In `habits`, category metadata is factored out into a dedicated normalized `categories` table (`id`, `name`, `slug`, `icon`, `color`). The `habits` table references `categories.id` via foreign key rather than storing redundant category descriptions.
  - In `habit_logs`, user display names, habit titles, and category details are not duplicated. They are retrieved via relational `JOIN` operations on `habits` and `users`.
  - In `user_badges`, badge details (`name`, `description`, `icon_url`, `criteria`) exist exclusively in `badges`, avoiding update anomalies.

---

## 5. Application CRUD Operations Mapping

| Operation | Database Action | SQL Statement Type | Endpoint | Impacted Tables |
| :--- | :--- | :--- | :--- | :--- |
| **CREATE** | Register User | `INSERT INTO users` | `POST /api/v1/auth/register` | `users` |
| **CREATE** | Create Habit | `INSERT INTO habits` | `POST /api/v1/habits` | `habits`, `categories` |
| **CREATE** | Record Check-in | `INSERT INTO habit_logs` | `POST /api/v1/habits/{id}/checkin` | `habit_logs` |
| **CREATE** | Send Friend Request | `INSERT INTO friendships` | `POST /api/v1/friends/request` | `friendships`, `notifications` |
| **READ** | Read User Profile | `SELECT ... FROM users WHERE id = ?` | `GET /api/v1/users/me` | `users` |
| **READ** | Read Active Habits | `SELECT ... FROM habits WHERE user_id = ?` | `GET /api/v1/habits` | `habits` |
| **READ** | Read Contribution Heatmap | `SELECT ... FROM habit_logs WHERE user_id = ? AND log_date BETWEEN ? AND ?` | `GET /api/v1/habits/calendar/heatmap` | `habit_logs` |
| **READ** | Read Friends & Requests | `SELECT ... FROM friendships JOIN users ON ...` | `GET /api/v1/friends` | `friendships`, `users` |
| **READ** | Read DBMS Records | `SELECT * FROM habit_logs JOIN habits ON ...` | `GET /api/v1/habits/db/records` | `habit_logs`, `habits` |
| **UPDATE** | Update Profile | `UPDATE users SET display_name = ?, bio = ? WHERE id = ?` | `PUT /api/v1/users/me` | `users` |
| **UPDATE** | Edit Habit Configuration | `UPDATE habits SET title = ?, target_count = ? WHERE id = ?` | `PUT /api/v1/habits/{id}` | `habits` |
| **UPDATE** | Mark Check-in Complete | `UPDATE habit_logs SET is_completed = TRUE, progress_count = ?` | `POST /api/v1/habits/{id}/checkin` | `habit_logs`, `habits`, `users` |
| **UPDATE** | Accept Friend Request | `UPDATE friendships SET status = 'accepted' WHERE id = ?` | `PUT /api/v1/friends/{id}/respond` | `friendships`, `notifications` |
| **DELETE** | Delete / Archive Habit | `DELETE FROM habits WHERE id = ?` | `DELETE /api/v1/habits/{id}` | `habits`, `habit_logs` (CASCADE) |
| **DELETE** | Remove Friend | `DELETE FROM friendships WHERE id = ?` | `DELETE /api/v1/friends/{id}` | `friendships` |

---

## 6. Core SQL Queries & Relational Operations

### 6.1 Habit Check-In & Streak Calculation
```sql
-- Retrieve the latest completed check-in prior to the target check-in date
SELECT * FROM habit_logs
WHERE habit_id = :habit_id 
  AND is_completed = TRUE 
  AND log_date < :checkin_date
ORDER BY log_date DESC 
LIMIT 1;

-- Insert or update today's check-in tuple
INSERT INTO habit_logs (habit_id, user_id, log_date, progress_count, is_completed, points_earned)
VALUES (:habit_id, :user_id, :target_date, :progress_count, :is_completed, :points_earned)
ON CONFLICT(habit_id, log_date) DO UPDATE SET
  progress_count = habit_logs.progress_count + :progress_count,
  is_completed = :is_completed;
```

### 6.2 Heatmap Contribution Query (Date-Based Aggregation)
```sql
-- Retrieve all logs for user within a 365-day interval
SELECT log_date, progress_count, is_completed, points_earned
FROM habit_logs
WHERE user_id = :current_user_id
  AND log_date >= :start_date
  AND log_date <= :end_date
ORDER BY log_date ASC;
```

### 6.3 Most Active Habit (Relational JOIN + GROUP BY + Aggregation)
```sql
-- Identify the habit with the highest completion count for the user
SELECT h.title, COUNT(hl.id) AS total_completions
FROM habits h
JOIN habit_logs hl ON h.id = hl.habit_id
WHERE h.user_id = :current_user_id 
  AND hl.is_completed = TRUE
GROUP BY h.id, h.title
ORDER BY total_completions DESC
LIMIT 1;
```

### 6.4 Weekly Trend Analysis (GROUP BY Date + Aggregate Count)
```sql
-- Compute daily completed habit count for the past 7 days
SELECT hl.log_date, COUNT(hl.id) AS daily_completed_count
FROM habit_logs hl
WHERE hl.user_id = :current_user_id
  AND hl.log_date >= :start_7d
  AND hl.log_date <= :today
  AND hl.is_completed = TRUE
GROUP BY hl.log_date
ORDER BY hl.log_date ASC;
```

### 6.5 Bilateral Friends List Query (Self-Referential JOIN with Status Filter)
```sql
-- Retrieve all accepted friends for the logged-in user
SELECT f.id AS friendship_id, u.id AS user_id, u.username, u.display_name, u.level, u.total_points, u.current_streak, u.avatar_url
FROM friendships f
JOIN users u ON (
    (u.id = f.addressee_id AND f.requester_id = :current_user_id) OR
    (u.id = f.requester_id AND f.addressee_id = :current_user_id)
)
WHERE (f.requester_id = :current_user_id OR f.addressee_id = :current_user_id)
  AND f.status = 'accepted';

-- Retrieve pending incoming requests for the logged-in user
SELECT f.id AS friendship_id, u.id AS requester_id, u.username, u.display_name, u.avatar_url, f.created_at
FROM friendships f
JOIN users u ON u.id = f.requester_id
WHERE f.addressee_id = :current_user_id
  AND f.status = 'pending';
```

### 6.6 Global Leaderboard with Dynamic Ranking
```sql
-- Order users by points and active streaks
SELECT id, username, display_name, avatar_url, total_points, level, current_streak
FROM users
ORDER BY total_points DESC, current_streak DESC, id ASC
LIMIT 50;

-- Calculate specific user's exact ranking
SELECT COUNT(id) + 1 AS user_rank
FROM users
WHERE total_points > :my_points
   OR (total_points = :my_points AND current_streak > :my_streak);
```

---

## 7. Database-Driven Heatmap & Analytics Data Flow

```
+-------------------------------------------------------------------------+
|                              TRANSACTION                                |
|        User clicks "Mark Complete" on habit checklist                   |
+-------------------------------------------------------------------------+
                                    |
                                    v
+-------------------------------------------------------------------------+
|                              SQL INSERT                                 |
|   INSERT INTO habit_logs (habit_id, user_id, log_date, is_completed)     |
+-------------------------------------------------------------------------+
                                    |
                                    v
+-------------------------------------------------------------------------+
|                           SQL AGGREGATION                               |
|   SELECT log_date, COUNT(id) FROM habit_logs GROUP BY log_date          |
+-------------------------------------------------------------------------+
                                    |
                                    v
+-------------------------------------------------------------------------+
|                             API RESPONSE                                |
|   [{date: "2026-08-18", completed_count: 3, points: 30, level: 3}, ...] |
+-------------------------------------------------------------------------+
                                    |
                                    v
+-------------------------------------------------------------------------+
|                         HEATMAP RENDER (UI)                             |
|   Dynamic color-coded cells: Level 0 (gray) to Level 4 (dark indigo)    |
+-------------------------------------------------------------------------+
```

---

## 8. Presentation Quick-Reference Guide (For Professors & Evaluators)

1. **How to show the database is connected**:
   - Navigate to the **Database Records** tab in the sidebar (`#database`).
   - Show live tuples from `habit_logs JOIN habits`, showing Primary Keys (`Log ID`), Foreign Keys (`habit_id`, `user_id`), status, and timestamp.
2. **How to demonstrate CRUD operations**:
   - **Create**: Add a habit on the **My Habits** page (`#habits`).
   - **Read**: View the habit checklist on the **Dashboard** (`#dashboard`) and heatmap on **Heatmap Calendar** (`#calendar`).
   - **Update**: Check-in on a habit to see streaks increment and XP update in the database.
   - **Delete**: Click Delete on a habit; show that all associated logs are deleted via `ON DELETE CASCADE`.
3. **How to demonstrate the Friend Request Database Fix**:
   - Register User 1 (`alice`) and User 2 (`bob`).
   - `alice` searches for `bob` &rarr; clicks "+ Add Friend".
   - Log in as `bob` &rarr; open **Friends & Social** &rarr; show the pending request under "Pending Incoming Requests".
   - Click "Accept" &rarr; verify both users now appear in each other's friends list and leaderboard.
4. **How to demonstrate SQL Aggregations**:
   - Open **SQL Analytics** (`#analytics`) to show the 7-day completion rate line chart rendered dynamically from `SQL GROUP BY log_date`.
