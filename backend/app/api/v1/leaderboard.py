from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import desc, func
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.models import User, Friendship
from app.schemas.schemas import LeaderboardResponse, LeaderboardEntry

router = APIRouter(prefix="/leaderboard", tags=["Leaderboard"])

@router.get("/global", response_model=LeaderboardResponse)
async def get_global_leaderboard(
    period: str = Query("all_time"),  # weekly, monthly, all_time
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(User).order_by(desc(User.total_points), desc(User.current_streak), User.id).limit(limit)
    res = await db.execute(stmt)
    top_users = res.scalars().all()

    rankings = []
    user_in_top = False
    my_entry = None

    for idx, u in enumerate(top_users, start=1):
        is_me = (u.id == current_user.id)
        entry = LeaderboardEntry(
            rank=idx,
            user_id=u.id,
            username=u.username,
            display_name=u.display_name,
            avatar_url=u.avatar_url,
            points=u.total_points,
            level=u.level,
            current_streak=u.current_streak,
            is_me=is_me
        )
        rankings.append(entry)
        if is_me:
            user_in_top = True
            my_entry = entry

    if not user_in_top:
        # Calculate my exact global rank
        count_stmt = select(func.count(User.id)).where(
            (User.total_points > current_user.total_points) |
            (
                (User.total_points == current_user.total_points) &
                (User.current_streak > current_user.current_streak)
            )
        )
        count_res = await db.execute(count_stmt)
        higher_count = count_res.scalar() or 0
        my_rank = higher_count + 1

        my_entry = LeaderboardEntry(
            rank=my_rank,
            user_id=current_user.id,
            username=current_user.username,
            display_name=current_user.display_name,
            avatar_url=current_user.avatar_url,
            points=current_user.total_points,
            level=current_user.level,
            current_streak=current_user.current_streak,
            is_me=True
        )

    return LeaderboardResponse(
        period=period,
        scope="global",
        rankings=rankings,
        user_rank=my_entry
    )


@router.get("/friends", response_model=LeaderboardResponse)
async def get_friends_leaderboard(
    period: str = Query("all_time"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Fetch friends
    f_stmt = select(
        Friendship.requester_id, Friendship.addressee_id
    ).where(
        (Friendship.requester_id == current_user.id) | (Friendship.addressee_id == current_user.id),
        Friendship.status == "accepted"
    )
    f_res = await db.execute(f_stmt)
    friend_ids = set()
    for req_id, addr_id in f_res.all():
        friend_ids.add(req_id if req_id != current_user.id else addr_id)
    friend_ids.add(current_user.id)  # Include user self

    stmt = (
        select(User)
        .where(User.id.in_(friend_ids))
        .order_by(desc(User.total_points), desc(User.current_streak), User.id)
    )
    res = await db.execute(stmt)
    users = res.scalars().all()

    rankings = []
    my_entry = None
    for idx, u in enumerate(users, start=1):
        is_me = (u.id == current_user.id)
        entry = LeaderboardEntry(
            rank=idx,
            user_id=u.id,
            username=u.username,
            display_name=u.display_name,
            avatar_url=u.avatar_url,
            points=u.total_points,
            level=u.level,
            current_streak=u.current_streak,
            is_me=is_me
        )
        rankings.append(entry)
        if is_me:
            my_entry = entry

    return LeaderboardResponse(
        period=period,
        scope="friends",
        rankings=rankings,
        user_rank=my_entry
    )
