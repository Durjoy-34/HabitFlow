from datetime import date, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from app.models.models import Habit, HabitLog, User, UserReward, Reward

async def update_habit_streak(
    session: AsyncSession,
    habit: Habit,
    user: User,
    checkin_date: date
) -> tuple[int, bool]:
    """
    Updates the streak for a habit upon check-in on `checkin_date`.
    Returns tuple of (new_streak, used_streak_freeze_boolean).
    """
    # Fetch previous completed logs for this habit before checkin_date
    stmt = (
        select(HabitLog)
        .where(
            HabitLog.habit_id == habit.id,
            HabitLog.is_completed == True,
            HabitLog.log_date < checkin_date
        )
        .order_by(HabitLog.log_date.desc())
    )
    result = await session.execute(stmt)
    prev_log = result.scalars().first()

    used_freeze = False
    if not prev_log:
        # First completion ever
        habit.current_streak = 1
    else:
        gap_days = (checkin_date - prev_log.log_date).days
        if gap_days == 1:
            # Consecutive day!
            habit.current_streak += 1
        elif gap_days == 2:
            # Missed 1 day. Check if user has a streak freeze token available!
            freeze_stmt = (
                select(UserReward)
                .join(Reward, UserReward.reward_id == Reward.id)
                .where(
                    UserReward.user_id == user.id,
                    Reward.type == "streak_freeze"
                )
                .order_by(UserReward.redeemed_at.asc())
            )
            freeze_res = await session.execute(freeze_stmt)
            freeze_token = freeze_res.scalars().first()

            if freeze_token:
                # Auto-consume 1 streak freeze token!
                await session.delete(freeze_token)
                used_freeze = True
                habit.current_streak += 1
            else:
                habit.current_streak = 1
        elif gap_days == 0:
            # Same day check-in update (e.g. progress count increase)
            pass
        else:
            # Missed > 1 day
            habit.current_streak = 1

    if habit.current_streak > habit.longest_streak:
        habit.longest_streak = habit.current_streak

    # Now update user overall daily streak
    await update_user_overall_streak(session, user, checkin_date)
    return habit.current_streak, used_freeze


async def update_user_overall_streak(session: AsyncSession, user: User, today: date):
    """
    Recalculates the user's overall daily active streak.
    A day is active if the user completed at least 1 habit log on that date.
    """
    # Check completed dates in descending order
    stmt = (
        select(HabitLog.log_date)
        .where(
            HabitLog.user_id == user.id,
            HabitLog.is_completed == True
        )
        .distinct()
        .order_by(HabitLog.log_date.desc())
    )
    res = await session.execute(stmt)
    completed_dates = set(res.scalars().all())

    if not completed_dates:
        user.current_streak = 0
        return

    streak = 0
    curr_date = today
    # If today is not completed yet, check if yesterday was completed
    if curr_date not in completed_dates:
        curr_date = today - timedelta(days=1)

    while curr_date in completed_dates:
        streak += 1
        curr_date = curr_date - timedelta(days=1)

    user.current_streak = streak
    if user.current_streak > user.longest_streak:
        user.longest_streak = user.current_streak
