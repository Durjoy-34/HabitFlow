from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.models import User, Reward, UserReward, Badge, UserBadge, HabitLog
from app.schemas.schemas import RewardRead, BadgeRead
from app.services.badge_service import check_and_award_badges

router = APIRouter(prefix="/rewards", tags=["Rewards"])

@router.get("", response_model=List[RewardRead])
async def list_rewards(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Fetch user owned reward IDs
    owned_stmt = select(UserReward.reward_id).where(UserReward.user_id == current_user.id)
    owned_res = await db.execute(owned_stmt)
    owned_ids = set(owned_res.scalars().all())

    stmt = select(Reward).order_by(Reward.cost_points.asc())
    res = await db.execute(stmt)
    rewards = res.scalars().all()

    output = []
    for r in rewards:
        output.append(RewardRead(
            id=r.id,
            name=r.name,
            description=r.description,
            cost_points=r.cost_points,
            type=r.type,
            image_url=r.image_url,
            is_owned=(r.id in owned_ids and r.type != "streak_freeze")  # freeze tokens can be bought multiple times!
        ))
    return output


@router.get("/badges", response_model=List[BadgeRead])
async def list_badges(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # 1. Dynamically evaluate and award any newly qualified badges
    new_unlocked = await check_and_award_badges(db, current_user)
    if new_unlocked:
        await db.commit()

    # 2. Fetch earned badges map
    earned_stmt = select(UserBadge).where(UserBadge.user_id == current_user.id)
    earned_res = await db.execute(earned_stmt)
    earned_map = {ub.badge_id: ub.earned_at for ub in earned_res.scalars().all()}

    # 3. Calculate total completed habits for progress tracking
    comp_stmt = select(func.count(HabitLog.id)).where(
        HabitLog.user_id == current_user.id,
        HabitLog.is_completed == True
    )
    comp_res = await db.execute(comp_stmt)
    total_completions = comp_res.scalar() or 0

    stmt = select(Badge).order_by(Badge.id.asc())
    res = await db.execute(stmt)
    badges = res.scalars().all()

    output = []
    for b in badges:
        is_unlocked = b.id in earned_map
        criteria = b.criteria or {}
        ctype = criteria.get("type", "")
        cval = criteria.get("value", 1)

        current_val = 0
        unit = "XP"
        if ctype == "completions":
            current_val = total_completions
            unit = "check-in" if cval == 1 else "check-ins"
        elif ctype == "streak":
            current_val = max(current_user.current_streak or 0, current_user.longest_streak or 0)
            unit = "days streak"
        elif ctype == "points":
            current_val = current_user.total_points or 0
            unit = "XP"
        elif ctype == "level":
            current_val = current_user.level or 1
            unit = "Level"

        progress_pct = min(100.0, round((current_val / cval * 100.0), 1)) if cval > 0 else 0.0
        if is_unlocked:
            progress_pct = 100.0

        output.append(BadgeRead(
            id=b.id,
            name=b.name,
            description=b.description,
            icon_url=b.icon_url,
            criteria=criteria,
            is_unlocked=is_unlocked,
            earned_at=earned_map.get(b.id),
            current_value=current_val,
            target_value=cval,
            progress_percentage=progress_pct,
            unit=unit
        ))
    return output



@router.post("/{reward_id}/redeem")
async def redeem_reward(
    reward_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Reward).where(Reward.id == reward_id)
    res = await db.execute(stmt)
    reward = res.scalars().first()
    if not reward:
        raise HTTPException(status_code=404, detail="Reward not found")

    if current_user.total_points < reward.cost_points:
        raise HTTPException(
            status_code=400,
            detail=f"Not enough points. Need {reward.cost_points} XP, but you have {current_user.total_points} XP."
        )

    # Check if already owned for non-consumable cosmetic/theme
    if reward.type in ["cosmetic", "theme"]:
        check_stmt = select(UserReward).where(
            UserReward.user_id == current_user.id,
            UserReward.reward_id == reward.id
        )
        check_res = await db.execute(check_stmt)
        if check_res.scalars().first():
            raise HTTPException(status_code=400, detail="You already own this reward!")

    # Deduct points
    current_user.total_points -= reward.cost_points

    # Record purchase
    user_reward = UserReward(user_id=current_user.id, reward_id=reward.id)
    db.add(user_reward)

    await db.commit()
    await db.refresh(current_user)

    return {
        "message": f"Successfully redeemed '{reward.name}'!",
        "remaining_points": current_user.total_points,
        "reward_name": reward.name,
        "reward_type": reward.type
    }
