from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from datetime import datetime
from sqlalchemy import or_, and_, desc
from app.core.database import get_db
from app.api.deps import get_current_user
from app.models.models import User, Friendship, HabitLog, Habit, UserBadge, Badge, Notification, Message
from app.schemas.schemas import FriendRequestSend, FriendRequestRespond, UserPublic, FriendActivity, MessageCreate, MessageRead

router = APIRouter(prefix="/friends", tags=["Friends"])

@router.post("/request")
async def send_friend_request(
    data: FriendRequestSend,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    target_query = data.username_or_id.strip()
    stmt = select(User)
    if target_query.isdigit():
        stmt = stmt.where(or_(User.id == int(target_query), User.username == target_query))
    else:
        stmt = stmt.where(User.username == target_query)

    res = await db.execute(stmt)
    target_user = res.scalars().first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    if target_user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot send friend request to yourself")

    # Check existing friendship record
    f_stmt = select(Friendship).where(
        (
            (Friendship.requester_id == current_user.id) & (Friendship.addressee_id == target_user.id)
        ) | (
            (Friendship.requester_id == target_user.id) & (Friendship.addressee_id == current_user.id)
        )
    )
    f_res = await db.execute(f_stmt)
    existing = f_res.scalars().first()

    if existing:
        if existing.status == "accepted":
            raise HTTPException(status_code=400, detail="You are already friends")
        elif existing.status == "pending":
            raise HTTPException(status_code=400, detail="Friend request already pending")
        else:
            existing.requester_id = current_user.id
            existing.addressee_id = target_user.id
            existing.status = "pending"
            await db.commit()
            return {"message": "Friend request re-sent"}

    friendship = Friendship(
        requester_id=current_user.id,
        addressee_id=target_user.id,
        status="pending"
    )
    db.add(friendship)

    # Notify addressee
    notif = Notification(
        user_id=target_user.id,
        type="friend_request",
        payload={
            "requester_id": current_user.id,
            "requester_username": current_user.username,
            "message": f"{current_user.display_name or current_user.username} sent you a friend request!"
        }
    )
    db.add(notif)
    await db.commit()
    return {"message": "Friend request sent successfully"}


@router.put("/{friendship_id}/respond")
async def respond_friend_request(
    friendship_id: int,
    body: FriendRequestRespond,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Friendship).where(
        Friendship.id == friendship_id,
        Friendship.addressee_id == current_user.id,
        Friendship.status == "pending"
    )
    res = await db.execute(stmt)
    friendship = res.scalars().first()
    if not friendship:
        raise HTTPException(status_code=404, detail="Pending friend request not found")

    if body.action == "accept":
        friendship.status = "accepted"
        # Notify requester
        notif = Notification(
            user_id=friendship.requester_id,
            type="friend_accepted",
            payload={
                "addressee_id": current_user.id,
                "addressee_username": current_user.username,
                "message": f"{current_user.display_name or current_user.username} accepted your friend request!"
            }
        )
        db.add(notif)
    elif body.action == "reject":
        friendship.status = "rejected"
    else:
        raise HTTPException(status_code=400, detail="Invalid action")

    await db.commit()
    return {"message": f"Friend request {body.action}ed"}


@router.get("")
async def get_friends_list(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Accepted friendships
    stmt = select(Friendship, User).join(
        User,
        ((User.id == Friendship.addressee_id) & (Friendship.requester_id == current_user.id)) |
        ((User.id == Friendship.requester_id) & (Friendship.addressee_id == current_user.id))
    ).where(
        ((Friendship.requester_id == current_user.id) | (Friendship.addressee_id == current_user.id)),
        Friendship.status == "accepted"
    )
    res = await db.execute(stmt)
    friends = []
    for f, u in res.all():
        friends.append({
            "friendship_id": f.id,
            "user": UserPublic.model_validate(u)
        })

    # Incoming pending requests
    inc_stmt = select(Friendship, User).join(User, User.id == Friendship.requester_id).where(
        Friendship.addressee_id == current_user.id,
        Friendship.status == "pending"
    )
    inc_res = await db.execute(inc_stmt)
    pending_incoming = []
    for f, u in inc_res.all():
        pending_incoming.append({
            "friendship_id": f.id,
            "requester": UserPublic.model_validate(u),
            "created_at": f.created_at
        })

    return {
        "friends": friends,
        "pending_incoming": pending_incoming
    }


@router.delete("/{friend_id}")
async def remove_friend(
    friend_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Friendship).where(
        (
            (Friendship.requester_id == current_user.id) & (Friendship.addressee_id == friend_id)
        ) | (
            (Friendship.requester_id == friend_id) & (Friendship.addressee_id == current_user.id)
        )
    )
    res = await db.execute(stmt)
    friendship = res.scalars().first()
    if not friendship:
        raise HTTPException(status_code=404, detail="Friendship not found")

    await db.delete(friendship)
    await db.commit()
    return {"message": "Friend removed"}


@router.get("/feed", response_model=List[FriendActivity])
async def get_friend_activity_feed(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Get all friend IDs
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
    friend_ids.add(current_user.id)  # Include user's own activity too

    activities = []

    # 1. Recent completed logs
    logs_stmt = (
        select(HabitLog, Habit, User)
        .join(Habit, HabitLog.habit_id == Habit.id)
        .join(User, HabitLog.user_id == User.id)
        .where(
            HabitLog.user_id.in_(friend_ids),
            HabitLog.is_completed == True
        )
        .order_by(desc(HabitLog.id))
        .limit(20)
    )
    logs_res = await db.execute(logs_stmt)
    for l, h, u in logs_res.all():
        activities.append(FriendActivity(
            id=l.id,
            user_id=u.id,
            username=u.username,
            display_name=u.display_name,
            avatar_url=u.avatar_url,
            activity_type="checkin",
            details=f"completed '{h.title}' {h.icon} (+{l.points_earned} XP)",
            created_at=datetime.combine(l.log_date, datetime.min.time())
        ))

    # 2. Recent unlocked badges
    badge_stmt = (
        select(UserBadge, Badge, User)
        .join(Badge, UserBadge.badge_id == Badge.id)
        .join(User, UserBadge.user_id == User.id)
        .where(UserBadge.user_id.in_(friend_ids))
        .order_by(desc(UserBadge.earned_at))
        .limit(10)
    )
    badge_res = await db.execute(badge_stmt)
    for ub, b, u in badge_res.all():
        activities.append(FriendActivity(
            id=ub.id + 100000,
            user_id=u.id,
            username=u.username,
            display_name=u.display_name,
            avatar_url=u.avatar_url,
            activity_type="badge_earned",
            details=f"unlocked badge '{b.name}' {b.icon_url}!",
            created_at=ub.earned_at
        ))

    # Sort all by created_at desc
    activities.sort(key=lambda x: x.created_at, reverse=True)
    return activities[:30]


# --- Messaging API Endpoints ---
@router.post("/messages", response_model=MessageRead)
async def send_message(
    data: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if data.recipient_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot send message to yourself")

    # Verify friendship exists and is accepted
    f_stmt = select(Friendship).where(
        (
            (Friendship.requester_id == current_user.id) & (Friendship.addressee_id == data.recipient_id)
        ) | (
            (Friendship.requester_id == data.recipient_id) & (Friendship.addressee_id == current_user.id)
        ),
        Friendship.status == "accepted"
    )
    f_res = await db.execute(f_stmt)
    if not f_res.scalars().first():
        raise HTTPException(status_code=400, detail="You must be friends with this user to send messages")

    msg = Message(
        sender_id=current_user.id,
        recipient_id=data.recipient_id,
        text=data.text.strip(),
        is_read=False
    )
    db.add(msg)

    # Add notification for recipient
    notif = Notification(
        user_id=data.recipient_id,
        type="new_message",
        payload={
            "sender_id": current_user.id,
            "sender_username": current_user.username,
            "message": f"New message from @{current_user.username}: {data.text[:40]}"
        }
    )
    db.add(notif)
    await db.commit()
    await db.refresh(msg)
    return msg


@router.get("/{friend_id}/messages", response_model=List[MessageRead])
async def get_messages_with_friend(
    friend_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = (
        select(Message)
        .where(
            (
                (Message.sender_id == current_user.id) & (Message.recipient_id == friend_id)
            ) | (
                (Message.sender_id == friend_id) & (Message.recipient_id == current_user.id)
            )
        )
        .order_by(Message.created_at.asc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.put("/{friend_id}/messages/read")
async def mark_messages_as_read(
    friend_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Message).where(
        Message.sender_id == friend_id,
        Message.recipient_id == current_user.id,
        Message.is_read == False
    )
    res = await db.execute(stmt)
    messages = res.scalars().all()
    for m in messages:
        m.is_read = True
    await db.commit()
    return {"message": "Messages marked as read", "count": len(messages)}

