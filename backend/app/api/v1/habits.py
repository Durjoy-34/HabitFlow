from datetime import date, datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, desc, and_
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.models import User, Habit, HabitLog, Category, Friendship, Badge, Reward
from app.schemas.schemas import (
    HabitCreate, HabitUpdate, HabitRead, LogCheckin, HabitLogRead, CalendarHeatmapEntry,
    CategoryRead, DbAnalyticsSummary, DbRecordsResponse, DbRecordItem, WeeklyTrendItem
)
from app.services.streak_engine import update_habit_streak
from app.services.points_engine import calculate_checkin_points, calculate_level
from app.services.badge_service import check_and_award_badges

router = APIRouter(prefix="/habits", tags=["Habits"])

@router.get("/categories", response_model=List[CategoryRead])
async def list_categories(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Category).order_by(Category.id.asc())
    res = await db.execute(stmt)
    categories = res.scalars().all()

    # Get habit count per category for current user
    count_stmt = (
        select(Habit.category, func.count(Habit.id))
        .where(Habit.user_id == current_user.id, Habit.is_archived == False)
        .group_by(Habit.category)
    )
    count_res = await db.execute(count_stmt)
    count_map = dict(count_res.all())

    output = []
    for c in categories:
        c_dto = CategoryRead.model_validate(c)
        c_dto.habit_count = count_map.get(c.slug, 0)
        output.append(c_dto)
    return output


@router.post("", response_model=HabitRead, status_code=status.HTTP_201_CREATED)
async def create_habit(
    habit_in: HabitCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    cat_slug = habit_in.category or "custom"
    cat_id = habit_in.category_id

    # If category_id not provided, try to find category by slug
    if not cat_id and cat_slug:
        cat_stmt = select(Category.id).where(Category.slug == cat_slug)
        cat_res = await db.execute(cat_stmt)
        cat_id = cat_res.scalar()

    habit = Habit(
        user_id=current_user.id,
        category_id=cat_id,
        title=habit_in.title.strip(),
        icon=habit_in.icon or "✨",
        category=cat_slug,
        frequency_type=habit_in.frequency_type or "daily",
        frequency_config=habit_in.frequency_config,
        target_count=habit_in.target_count or 1,
        color=habit_in.color or "#6366F1",
        reminder_time=habit_in.reminder_time
    )
    db.add(habit)
    await db.commit()
    await db.refresh(habit)
    return habit


@router.get("", response_model=List[HabitRead])
async def list_habits(
    include_archived: bool = Query(False),
    category: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Habit).where(Habit.user_id == current_user.id)
    if not include_archived:
        stmt = stmt.where(Habit.is_archived == False)
    if category:
        stmt = stmt.where(Habit.category == category)
    stmt = stmt.order_by(Habit.created_at.desc())

    res = await db.execute(stmt)
    habits = res.scalars().all()

    today = date.today()
    logs_stmt = select(HabitLog.habit_id).where(
        HabitLog.user_id == current_user.id,
        HabitLog.log_date == today,
        HabitLog.is_completed == True
    )
    logs_res = await db.execute(logs_stmt)
    completed_habit_ids = set(logs_res.scalars().all())

    result = []
    for h in habits:
        h_dto = HabitRead.model_validate(h)
        h_dto.completed_today = h.id in completed_habit_ids
        result.append(h_dto)

    return result


@router.get("/{habit_id}", response_model=HabitRead)
async def get_habit(
    habit_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Habit).where(Habit.id == habit_id, Habit.user_id == current_user.id)
    res = await db.execute(stmt)
    habit = res.scalars().first()
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")

    today = date.today()
    log_stmt = select(HabitLog).where(
        HabitLog.habit_id == habit.id,
        HabitLog.log_date == today,
        HabitLog.is_completed == True
    )
    log_res = await db.execute(log_stmt)
    is_completed_today = log_res.scalars().first() is not None

    h_dto = HabitRead.model_validate(habit)
    h_dto.completed_today = is_completed_today
    return h_dto


@router.put("/{habit_id}", response_model=HabitRead)
async def update_habit(
    habit_id: int,
    habit_in: HabitUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Habit).where(Habit.id == habit_id, Habit.user_id == current_user.id)
    res = await db.execute(stmt)
    habit = res.scalars().first()
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")

    if habit_in.title is not None:
        habit.title = habit_in.title.strip()
    if habit_in.icon is not None:
        habit.icon = habit_in.icon
    if habit_in.category is not None:
        habit.category = habit_in.category
    if habit_in.frequency_type is not None:
        habit.frequency_type = habit_in.frequency_type
    if habit_in.frequency_config is not None:
        habit.frequency_config = habit_in.frequency_config
    if habit_in.target_count is not None:
        habit.target_count = habit_in.target_count
    if habit_in.color is not None:
        habit.color = habit_in.color
    if habit_in.reminder_time is not None:
        habit.reminder_time = habit_in.reminder_time
    if habit_in.is_archived is not None:
        habit.is_archived = habit_in.is_archived

    await db.commit()
    await db.refresh(habit)
    return habit


@router.delete("/{habit_id}")
async def delete_habit(
    habit_id: int,
    hard_delete: bool = Query(False),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Habit).where(Habit.id == habit_id, Habit.user_id == current_user.id)
    res = await db.execute(stmt)
    habit = res.scalars().first()
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")

    if hard_delete:
        await db.delete(habit)
        await db.commit()
        return {"message": "Habit permanently deleted"}
    else:
        habit.is_archived = True
        await db.commit()
        return {"message": "Habit archived successfully"}


@router.post("/{habit_id}/checkin")
async def checkin_habit(
    habit_id: int,
    log_in: LogCheckin,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Habit).where(Habit.id == habit_id, Habit.user_id == current_user.id)
    res = await db.execute(stmt)
    habit = res.scalars().first()
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found")

    target_date = log_in.log_date or date.today()

    # Find or create log
    log_stmt = select(HabitLog).where(HabitLog.habit_id == habit.id, HabitLog.log_date == target_date)
    log_res = await db.execute(log_stmt)
    log = log_res.scalars().first()

    was_completed = log.is_completed if log else False

    if not log:
        log = HabitLog(
            habit_id=habit.id,
            user_id=current_user.id,
            log_date=target_date,
            progress_count=0,
            is_completed=False,
            points_earned=0
        )
        db.add(log)

    log.progress_count = max(0, log.progress_count + (log_in.progress_count or 1))
    
    # Check if target met
    is_now_completed = log.progress_count >= habit.target_count
    log.is_completed = is_now_completed

    points_awarded = 0
    used_freeze = False
    new_badges = []

    if is_now_completed and not was_completed:
        # Calculate streak update
        new_streak, used_freeze = await update_habit_streak(db, habit, current_user, target_date)
        
        # Calculate points
        points_awarded = calculate_checkin_points(new_streak)
        log.points_earned = points_awarded
        current_user.total_points += points_awarded
        current_user.level = calculate_level(current_user.total_points)

        await db.flush()

        # Check badge criteria
        new_badges = await check_and_award_badges(db, current_user)

    await db.commit()
    await db.refresh(habit)
    await db.refresh(log)
    await db.refresh(current_user)

    return {
        "log": HabitLogRead.model_validate(log),
        "habit_current_streak": habit.current_streak,
        "habit_longest_streak": habit.longest_streak,
        "points_earned": points_awarded,
        "total_points": current_user.total_points,
        "user_level": current_user.level,
        "user_current_streak": current_user.current_streak,
        "used_streak_freeze": used_freeze,
        "unlocked_badges": new_badges
    }


@router.get("/calendar/heatmap", response_model=List[CalendarHeatmapEntry])
async def get_calendar_heatmap(
    habit_id: Optional[int] = Query(None),
    days: int = Query(365, ge=30, le=730),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    end_date = date.today()
    start_date = end_date - timedelta(days=days)

    stmt = select(HabitLog).where(
        HabitLog.user_id == current_user.id,
        HabitLog.log_date >= start_date,
        HabitLog.log_date <= end_date
    )
    if habit_id:
        stmt = stmt.where(HabitLog.habit_id == habit_id)

    res = await db.execute(stmt)
    logs = res.scalars().all()

    # Aggregate by date string
    log_map = {}
    for l in logs:
        d_str = l.log_date.isoformat()
        if d_str not in log_map:
            log_map[d_str] = {"count": 0, "completed": 0, "points": 0}
        log_map[d_str]["count"] += l.progress_count
        if l.is_completed:
            log_map[d_str]["completed"] += 1
        log_map[d_str]["points"] += l.points_earned

    heatmap = []
    curr = start_date
    while curr <= end_date:
        d_str = curr.isoformat()
        info = log_map.get(d_str, {"count": 0, "completed": 0, "points": 0})
        
        # Calculate level 0..4 for GitHub contribution color intensity
        c = info["completed"]
        if c == 0:
            lvl = 0
        elif c == 1:
            lvl = 1
        elif c == 2:
            lvl = 2
        elif c <= 4:
            lvl = 3
        else:
            lvl = 4

        heatmap.append(CalendarHeatmapEntry(
            date=d_str,
            count=info["count"],
            completed_count=info["completed"],
            points=info["points"],
            level=lvl
        ))
        curr += timedelta(days=1)

    return heatmap


@router.get("/analytics/summary", response_model=DbAnalyticsSummary)
async def get_analytics_summary(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    today = date.today()

    # 1. Total Habits
    total_habits_stmt = select(func.count(Habit.id)).where(Habit.user_id == current_user.id)
    total_habits_res = await db.execute(total_habits_stmt)
    total_habits = total_habits_res.scalar() or 0

    # 2. Active Habits
    active_habits_stmt = select(func.count(Habit.id)).where(
        Habit.user_id == current_user.id,
        Habit.is_archived == False
    )
    active_habits_res = await db.execute(active_habits_stmt)
    active_habits = active_habits_res.scalar() or 0

    # 3. Completed Today
    completed_today_stmt = select(func.count(HabitLog.id)).where(
        HabitLog.user_id == current_user.id,
        HabitLog.log_date == today,
        HabitLog.is_completed == True
    )
    completed_today_res = await db.execute(completed_today_stmt)
    completed_today = completed_today_res.scalar() or 0

    # 4. Total Habit Logs
    total_logs_stmt = select(func.count(HabitLog.id)).where(HabitLog.user_id == current_user.id)
    total_logs_res = await db.execute(total_logs_stmt)
    total_habit_logs = total_logs_res.scalar() or 0

    # 5. Completion Rate
    completion_rate = round((completed_today / active_habits) * 100.0, 1) if active_habits > 0 else 0.0

    # 6. Most Active Habit (SQL JOIN + GROUP BY + COUNT + ORDER BY DESC + LIMIT 1)
    most_active_stmt = (
        select(Habit.title, func.count(HabitLog.id).label("comp_count"))
        .join(HabitLog, Habit.id == HabitLog.habit_id)
        .where(Habit.user_id == current_user.id, HabitLog.is_completed == True)
        .group_by(Habit.id, Habit.title)
        .order_by(func.count(HabitLog.id).desc())
        .limit(1)
    )
    most_active_res = await db.execute(most_active_stmt)
    most_active_row = most_active_res.first()
    most_active_habit = most_active_row[0] if most_active_row else "None"
    most_active_habit_count = most_active_row[1] if most_active_row else 0

    # 7. Past 7-Day Weekly Completion Trend (SQL GROUP BY Date)
    start_7d = today - timedelta(days=6)
    trend_stmt = (
        select(HabitLog.log_date, func.count(HabitLog.id).label("comp_count"))
        .where(
            HabitLog.user_id == current_user.id,
            HabitLog.log_date >= start_7d,
            HabitLog.log_date <= today,
            HabitLog.is_completed == True
        )
        .group_by(HabitLog.log_date)
    )
    trend_res = await db.execute(trend_stmt)
    trend_map = {row[0]: row[1] for row in trend_res.all()}

    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    weekly_trend = []
    curr = start_7d
    while curr <= today:
        completed = trend_map.get(curr, 0)
        tot = max(active_habits, 1) if active_habits > 0 else 1
        rate = round((completed / tot) * 100.0, 1) if active_habits > 0 else 0.0
        weekly_trend.append(WeeklyTrendItem(
            day=day_names[curr.weekday()],
            date=curr.isoformat(),
            completed=completed,
            total=active_habits,
            rate=min(100.0, rate)
        ))
        curr += timedelta(days=1)

    # 8. Relational Database Table Row Counts (Demonstrating DBMS Scale)
    users_cnt = (await db.execute(select(func.count(User.id)))).scalar() or 0
    categories_cnt = (await db.execute(select(func.count(Category.id)))).scalar() or 0
    habits_cnt = (await db.execute(select(func.count(Habit.id)))).scalar() or 0
    logs_cnt = (await db.execute(select(func.count(HabitLog.id)))).scalar() or 0
    friendships_cnt = (await db.execute(select(func.count(Friendship.id)))).scalar() or 0

    db_table_counts = {
        "users": users_cnt,
        "categories": categories_cnt,
        "habits": habits_cnt,
        "habit_logs": logs_cnt,
        "friendships": friendships_cnt
    }

    return DbAnalyticsSummary(
        total_habits=total_habits,
        active_habits=active_habits,
        completed_today=completed_today,
        total_habit_logs=total_habit_logs,
        completion_rate=completion_rate,
        current_streak=current_user.current_streak,
        longest_streak=current_user.longest_streak,
        total_points=current_user.total_points,
        level=current_user.level,
        most_active_habit=most_active_habit,
        most_active_habit_count=most_active_habit_count,
        weekly_trend=weekly_trend,
        db_table_counts=db_table_counts
    )


@router.get("/db/records", response_model=DbRecordsResponse)
async def get_db_records(
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(HabitLog, Habit)
        .join(Habit, HabitLog.habit_id == Habit.id)
        .where(HabitLog.user_id == current_user.id)
        .order_by(desc(HabitLog.log_date), desc(HabitLog.id))
        .limit(limit)
    )
    res = await db.execute(stmt)
    rows = res.all()

    records = []
    for log, habit in rows:
        records.append(DbRecordItem(
            log_id=log.id,
            habit_id=habit.id,
            user_id=log.user_id,
            habit_title=habit.title,
            habit_icon=habit.icon or "✨",
            category=habit.category or "custom",
            log_date=log.log_date.isoformat(),
            progress_count=log.progress_count,
            target_count=habit.target_count,
            is_completed=log.is_completed,
            points_earned=log.points_earned
        ))

    return DbRecordsResponse(
        total_records=len(records),
        records=records
    )
