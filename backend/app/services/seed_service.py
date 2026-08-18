from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from app.models.models import Badge, Reward, Category

DEFAULT_CATEGORIES = [
    {
        "name": "Health & Fitness",
        "slug": "health",
        "icon": "💪",
        "color": "#10B981",
        "description": "Physical health, gym workouts, hydration, and nutrition."
    },
    {
        "name": "Study & Learning",
        "slug": "study",
        "icon": "📚",
        "color": "#6366F1",
        "description": "Academic studies, reading, course assignments, and skill mastery."
    },
    {
        "name": "Mindfulness & Wellness",
        "slug": "mindfulness",
        "icon": "🧘",
        "color": "#EC4899",
        "description": "Meditation, sleep schedule, reflection, and mental health."
    },
    {
        "name": "Work & Productivity",
        "slug": "productivity",
        "icon": "⚡",
        "color": "#F59E0B",
        "description": "Deep work, task completion, coding, and career goals."
    },
    {
        "name": "Personal Growth",
        "slug": "growth",
        "icon": "🌱",
        "color": "#06B6D4",
        "description": "Journaling, gratitude, creative hobbies, and daily disciplines."
    },
    {
        "name": "Custom & Other",
        "slug": "custom",
        "icon": "✨",
        "color": "#8B5CF6",
        "description": "User-defined custom habits and flexible personal routines."
    }
]

DEFAULT_BADGES = [
    {
        "name": "First Step",
        "description": "Complete your very first habit check-in!",
        "icon_url": "🌱",
        "criteria": {"type": "completions", "value": 1}
    },
    {
        "name": "7-Day Streak",
        "description": "Maintain a check-in streak for 7 consecutive days.",
        "icon_url": "🔥",
        "criteria": {"type": "streak", "value": 7}
    },
    {
        "name": "30-Day Master",
        "description": "Achieve an incredible 30-day streak!",
        "icon_url": "⚡",
        "criteria": {"type": "streak", "value": 30}
    },
    {
        "name": "100 Habits Completed",
        "description": "Complete a total of 100 habit check-ins.",
        "icon_url": "🎯",
        "criteria": {"type": "completions", "value": 100}
    },
    {
        "name": "500 Points Club",
        "description": "Earn 500 total XP points.",
        "icon_url": "⭐",
        "criteria": {"type": "points", "value": 500}
    },
    {
        "name": "Consistency King",
        "description": "Reach Level 5 in HabitFlow.",
        "icon_url": "👑",
        "criteria": {"type": "level", "value": 5}
    }
]

DEFAULT_REWARDS = [
    {
        "name": "Streak Freeze Token",
        "description": "Automatically saves your habit streak if you miss a single day!",
        "cost_points": 100,
        "type": "streak_freeze",
        "image_url": "❄️"
    },
    {
        "name": "Cyberpunk Neon Theme",
        "description": "Unlock futuristic neon glow highlights for your app dashboard.",
        "cost_points": 250,
        "type": "theme",
        "image_url": "🌃"
    },
    {
        "name": "Golden Dragon Avatar Frame",
        "description": "Display a legendary animated gold border on your profile.",
        "cost_points": 400,
        "type": "cosmetic",
        "image_url": "🐲"
    },
    {
        "name": "Emerald Forest Theme",
        "description": "Sleek nature green glassmorphic design theme.",
        "cost_points": 200,
        "type": "theme",
        "image_url": "🌿"
    },
    {
        "name": "Diamond Aura Frame",
        "description": "A sparkling diamond frame for top habit warriors.",
        "cost_points": 600,
        "type": "cosmetic",
        "image_url": "💎"
    }
]

async def seed_initial_data(session: AsyncSession):
    # Check categories
    cat_count_res = await session.execute(select(func.count(Category.id)))
    cat_count = cat_count_res.scalar() or 0
    if cat_count == 0:
        for c in DEFAULT_CATEGORIES:
            session.add(Category(**c))

    # Check badges
    badge_count_res = await session.execute(select(func.count(Badge.id)))
    badge_count = badge_count_res.scalar() or 0
    if badge_count == 0:
        for b in DEFAULT_BADGES:
            session.add(Badge(**b))

    # Check rewards
    reward_count_res = await session.execute(select(func.count(Reward.id)))
    reward_count = reward_count_res.scalar() or 0
    if reward_count == 0:
        for r in DEFAULT_REWARDS:
            session.add(Reward(**r))

    await session.commit()
