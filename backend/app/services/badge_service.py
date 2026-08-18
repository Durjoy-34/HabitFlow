from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from app.models.models import User, Badge, UserBadge, HabitLog, Notification

async def check_and_award_badges(session: AsyncSession, user: User) -> list[dict]:
    """
    Evaluates all badges criteria against user's progress and awards any new badges.
    Returns a list of newly unlocked badge dictionaries.
    """
    # Fetch all existing badge IDs already unlocked by user
    earned_stmt = select(UserBadge.badge_id).where(UserBadge.user_id == user.id)
    earned_res = await session.execute(earned_stmt)
    earned_badge_ids = set(earned_res.scalars().all())

    # Fetch all badges in catalog
    all_badges_stmt = select(Badge)
    all_badges_res = await session.execute(all_badges_stmt)
    badges = all_badges_res.scalars().all()

    # Calculate metrics
    # 1. Total habit completions
    comp_stmt = select(func.count(HabitLog.id)).where(
        HabitLog.user_id == user.id,
        HabitLog.is_completed == True
    )
    comp_res = await session.execute(comp_stmt)
    total_completions = comp_res.scalar() or 0

    unlocked_new = []

    for badge in badges:
        if badge.id in earned_badge_ids:
            continue

        criteria = badge.criteria or {}
        ctype = criteria.get("type")
        cval = criteria.get("value", 0)

        should_award = False

        if ctype == "streak":
            if user.current_streak >= cval or user.longest_streak >= cval:
                should_award = True
        elif ctype == "completions":
            if total_completions >= cval:
                should_award = True
        elif ctype == "points":
            if user.total_points >= cval:
                should_award = True
        elif ctype == "level":
            if user.level >= cval:
                should_award = True

        if should_award:
            # Award badge
            user_badge = UserBadge(user_id=user.id, badge_id=badge.id)
            session.add(user_badge)

            # Create notification
            notification = Notification(
                user_id=user.id,
                type="badge_unlocked",
                payload={
                    "badge_id": badge.id,
                    "badge_name": badge.name,
                    "icon_url": badge.icon_url,
                    "message": f"🏆 Unlocked Badge: {badge.name}! {badge.description}"
                }
            )
            session.add(notification)
            unlocked_new.append({
                "id": badge.id,
                "name": badge.name,
                "description": badge.description,
                "icon_url": badge.icon_url
            })

    return unlocked_new
