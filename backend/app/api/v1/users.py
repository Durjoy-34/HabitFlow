from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.models import User, Friendship
from app.schemas.schemas import UserRead, UserUpdate, UserPublic

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/me", response_model=UserRead)
async def get_my_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/me", response_model=UserRead)
async def update_my_profile(
    user_in: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if user_in.display_name is not None:
        current_user.display_name = user_in.display_name
    if user_in.avatar_url is not None:
        current_user.avatar_url = user_in.avatar_url
    if user_in.bio is not None:
        current_user.bio = user_in.bio
    if user_in.timezone is not None:
        current_user.timezone = user_in.timezone
    if user_in.privacy is not None:
        if user_in.privacy in ["public", "friends", "private"]:
            current_user.privacy = user_in.privacy
    if user_in.status is not None:
        current_user.status = user_in.status.strip()

    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.get("/search", response_model=List[UserPublic])
async def search_users(
    q: str = Query(..., min_length=1),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(User)
        .where(
            User.id != current_user.id,
            or_(
                User.username.ilike(f"%{q}%"),
                User.display_name.ilike(f"%{q}%")
            )
        )
        .limit(20)
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/{user_id}", response_model=UserPublic)
async def get_user_profile(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    target_user = result.scalars().first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    # Check privacy settings
    if target_user.privacy == "private" and target_user.id != current_user.id:
        raise HTTPException(status_code=403, detail="This user profile is private")

    if target_user.privacy == "friends" and target_user.id != current_user.id:
        # Check if friends
        f_stmt = select(Friendship).where(
            (
                (Friendship.requester_id == current_user.id) & (Friendship.addressee_id == target_user.id)
            ) | (
                (Friendship.requester_id == target_user.id) & (Friendship.addressee_id == current_user.id)
            ),
            Friendship.status == "accepted"
        )
        f_res = await db.execute(f_stmt)
        if not f_res.scalars().first():
            raise HTTPException(status_code=403, detail="This profile is visible to friends only")

    return target_user
