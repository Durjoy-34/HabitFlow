from datetime import datetime, date, time
from typing import Optional, List, Any, Dict
from pydantic import BaseModel, EmailStr, Field, ConfigDict

# --- Auth Schemas ---
class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    type: Optional[str] = None

class UserRegister(BaseModel):
    username: str = Field(..., min_length=3, max_length=30)
    email: EmailStr
    password: str = Field(..., min_length=6)
    display_name: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class PasswordReset(BaseModel):
    email: EmailStr
    new_password: str = Field(..., min_length=6)


# --- Category Schemas ---
class CategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    icon: str = "📁"
    color: str = "#6366F1"
    description: Optional[str] = None
    habit_count: Optional[int] = 0

class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    slug: str = Field(..., min_length=1, max_length=50)
    icon: Optional[str] = "📁"
    color: Optional[str] = "#6366F1"
    description: Optional[str] = None


# --- User Schemas ---
class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: EmailStr
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    timezone: str = "UTC"
    privacy: str = "public"
    status: str = "Available"
    total_points: int = 0
    level: int = 1
    current_streak: int = 0
    longest_streak: int = 0
    created_at: datetime

class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    privacy: str = "public"
    status: str = "Available"
    level: int = 1
    total_points: int = 0
    current_streak: int = 0
    longest_streak: int = 0

class UserUpdate(BaseModel):
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    timezone: Optional[str] = None
    privacy: Optional[str] = None
    status: Optional[str] = None


# --- Message Schemas ---
class MessageCreate(BaseModel):
    recipient_id: int
    text: str = Field(..., min_length=1)

class MessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sender_id: int
    recipient_id: int
    text: str
    is_read: bool
    created_at: datetime



# --- Habit Schemas ---
class HabitCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=100)
    icon: Optional[str] = "✨"
    category: Optional[str] = "custom"
    category_id: Optional[int] = None
    frequency_type: Optional[str] = "daily"
    frequency_config: Optional[Dict[str, Any]] = None
    target_count: Optional[int] = 1
    color: Optional[str] = "#6366F1"
    reminder_time: Optional[time] = None

class HabitUpdate(BaseModel):
    title: Optional[str] = None
    icon: Optional[str] = None
    category: Optional[str] = None
    category_id: Optional[int] = None
    frequency_type: Optional[str] = None
    frequency_config: Optional[Dict[str, Any]] = None
    target_count: Optional[int] = None
    color: Optional[str] = None
    reminder_time: Optional[time] = None
    is_archived: Optional[bool] = None

class HabitRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    category_id: Optional[int] = None
    title: str
    icon: str
    category: str
    frequency_type: str
    frequency_config: Optional[Dict[str, Any]] = None
    target_count: int
    color: str
    reminder_time: Optional[time] = None
    is_archived: bool
    current_streak: int
    longest_streak: int
    completed_today: bool = False
    created_at: datetime

class LogCheckin(BaseModel):
    log_date: Optional[date] = None  # Default to today if null
    progress_count: Optional[int] = 1

class HabitLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    habit_id: int
    user_id: int
    log_date: date
    progress_count: int
    is_completed: bool
    points_earned: int

class CalendarHeatmapEntry(BaseModel):
    date: str
    count: int
    completed_count: int
    points: int
    level: int  # 0 to 4 intensity level for GitHub-style heatmap


# --- DBMS Analytics & Records Schemas ---
class WeeklyTrendItem(BaseModel):
    day: str
    date: str
    completed: int
    total: int
    rate: float

class DbAnalyticsSummary(BaseModel):
    total_habits: int
    active_habits: int
    completed_today: int
    total_habit_logs: int
    completion_rate: float
    current_streak: int
    longest_streak: int
    total_points: int
    level: int
    most_active_habit: Optional[str] = "None"
    most_active_habit_count: int = 0
    weekly_trend: List[WeeklyTrendItem] = []
    db_table_counts: Dict[str, int] = {}

class DbRecordItem(BaseModel):
    log_id: int
    habit_id: int
    user_id: int
    habit_title: str
    habit_icon: str
    category: str
    log_date: str
    progress_count: int
    target_count: int
    is_completed: bool
    points_earned: int

class DbRecordsResponse(BaseModel):
    total_records: int
    records: List[DbRecordItem]


# --- Social Schemas ---
class FriendRequestSend(BaseModel):
    username_or_id: str

class FriendRequestRespond(BaseModel):
    action: str  # 'accept', 'reject'

class FriendshipRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    requester_id: int
    addressee_id: int
    status: str
    created_at: datetime
    friend_user: UserPublic

class FriendActivity(BaseModel):
    id: int
    user_id: int
    username: str
    display_name: Optional[str]
    avatar_url: Optional[str]
    activity_type: str  # checkin, badge_earned, streak_milestone
    details: str
    created_at: datetime


# --- Leaderboard Schemas ---
class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    username: str
    display_name: Optional[str] = None
    avatar_url: Optional[str] = None
    points: int
    level: int
    current_streak: int
    is_me: bool = False

class LeaderboardResponse(BaseModel):
    period: str  # weekly, monthly, all_time
    scope: str   # global, friends
    rankings: List[LeaderboardEntry]
    user_rank: Optional[LeaderboardEntry] = None


# --- Rewards & Badges Schemas ---
class BadgeRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: Optional[str] = None
    icon_url: Optional[str] = None
    criteria: Dict[str, Any]
    is_unlocked: bool = False
    earned_at: Optional[datetime] = None
    current_value: Optional[int] = 0
    target_value: Optional[int] = 0
    progress_percentage: Optional[float] = 0.0
    unit: Optional[str] = None


class RewardRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: Optional[str] = None
    cost_points: int
    type: str
    image_url: Optional[str] = None
    is_owned: bool = False

class RewardRedeem(BaseModel):
    reward_id: int


# --- Notification Schemas ---
class NotificationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    type: str
    payload: Optional[Dict[str, Any]] = None
    is_read: bool
    created_at: datetime
