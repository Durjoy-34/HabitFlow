import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import engine, Base, AsyncSessionLocal
from app.services.seed_service import seed_initial_data

import uuid

@pytest.fixture
def anyio_backend():
    return 'asyncio'

@pytest.mark.anyio
async def test_health_and_register_and_dbms_analytics():
    # Initialize DB tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        await seed_initial_data(session)

    uid = uuid.uuid4().hex[:6]
    uname = f"testwarrior_{uid}"
    uemail = f"warrior_{uid}@example.com"

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # 1. Register User A
        reg_resp = await ac.post("/api/v1/auth/register", json={
            "username": uname,
            "email": uemail,
            "password": "secretpassword123",
            "display_name": "Test Warrior"
        })
        assert reg_resp.status_code == 200
        data = reg_resp.json()
        assert "access_token" in data
        token = data["access_token"]

        # 2. Get profile and verify default status
        me_resp = await ac.get("/api/v1/users/me", headers={"Authorization": f"Bearer {token}"})
        assert me_resp.status_code == 200
        user_data = me_resp.json()
        assert user_data["username"] == uname
        assert user_data["status"] == "Available"

        # 3. Update status to 'In Focus'
        update_resp = await ac.put("/api/v1/users/me", json={"status": "In Focus"}, headers={"Authorization": f"Bearer {token}"})
        assert update_resp.status_code == 200
        assert update_resp.json()["status"] == "In Focus"

        # 4. List Categories
        cat_resp = await ac.get("/api/v1/habits/categories", headers={"Authorization": f"Bearer {token}"})
        assert cat_resp.status_code == 200
        categories = cat_resp.json()
        assert len(categories) >= 5

        # 5. Create Habit
        habit_resp = await ac.post("/api/v1/habits", json={
            "title": "Morning Hydration",
            "icon": "💧",
            "category": "health",
            "target_count": 1,
            "color": "#10B981"
        }, headers={"Authorization": f"Bearer {token}"})
        assert habit_resp.status_code == 201
        habit = habit_resp.json()
        habit_id = habit["id"]

        # 6. Checkin Habit
        checkin_resp = await ac.post(f"/api/v1/habits/{habit_id}/checkin", json={
            "progress_count": 1
        }, headers={"Authorization": f"Bearer {token}"})
        assert checkin_resp.status_code == 200
        cdata = checkin_resp.json()
        assert cdata["points_earned"] > 0
        assert cdata["habit_current_streak"] == 1

        # 7. Check Calendar Heatmap
        heat_resp = await ac.get("/api/v1/habits/calendar/heatmap?days=30", headers={"Authorization": f"Bearer {token}"})
        assert heat_resp.status_code == 200
        heatmap = heat_resp.json()
        assert len(heatmap) >= 30
        completed_cells = [c for c in heatmap if c["completed_count"] > 0]
        assert len(completed_cells) >= 1

        # 8. Check DBMS Analytics Summary
        ana_resp = await ac.get("/api/v1/habits/analytics/summary", headers={"Authorization": f"Bearer {token}"})
        assert ana_resp.status_code == 200
        analytics = ana_resp.json()
        assert analytics["total_habits"] == 1
        assert analytics["completed_today"] == 1
        assert analytics["active_habits"] == 1
        assert analytics["completion_rate"] == 100.0
        assert analytics["most_active_habit"] == "Morning Hydration"
        assert len(analytics["weekly_trend"]) == 7

        # 9. Check DBMS Records Explorer
        rec_resp = await ac.get("/api/v1/habits/db/records", headers={"Authorization": f"Bearer {token}"})
        assert rec_resp.status_code == 200
        recs = rec_resp.json()
        assert recs["total_records"] >= 1
        assert recs["records"][0]["habit_title"] == "Morning Hydration"


@pytest.mark.anyio
async def test_full_friend_and_messaging_flow():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        uid_a = uuid.uuid4().hex[:6]
        uid_b = uuid.uuid4().hex[:6]
        uid_c = uuid.uuid4().hex[:6]

        # Register User A (Alice)
        res_a = await ac.post("/api/v1/auth/register", json={
            "username": f"alice_{uid_a}",
            "email": f"alice_{uid_a}@example.com",
            "password": "password123",
            "display_name": "Alice Database"
        })
        assert res_a.status_code == 200
        token_a = res_a.json()["access_token"]
        alice_id = (await ac.get("/api/v1/users/me", headers={"Authorization": f"Bearer {token_a}"})).json()["id"]

        # Register User B (Bob)
        res_b = await ac.post("/api/v1/auth/register", json={
            "username": f"bob_{uid_b}",
            "email": f"bob_{uid_b}@example.com",
            "password": "password123",
            "display_name": "Bob Schema"
        })
        assert res_b.status_code == 200
        token_b = res_b.json()["access_token"]
        bob_id = (await ac.get("/api/v1/users/me", headers={"Authorization": f"Bearer {token_b}"})).json()["id"]

        # Register User C (Charlie - stranger)
        res_c = await ac.post("/api/v1/auth/register", json={
            "username": f"charlie_{uid_c}",
            "email": f"charlie_{uid_c}@example.com",
            "password": "password123",
            "display_name": "Charlie Stranger"
        })
        assert res_c.status_code == 200
        token_c = res_c.json()["access_token"]

        # 1. Charlie attempts to message Alice before being friends -> should fail 400
        msg_fail = await ac.post("/api/v1/friends/messages", json={
            "recipient_id": alice_id,
            "text": "Hello stranger!"
        }, headers={"Authorization": f"Bearer {token_c}"})
        assert msg_fail.status_code == 400

        # 2. Alice sends friend request to Bob
        req_res = await ac.post("/api/v1/friends/request", json={
            "username_or_id": f"bob_{uid_b}"
        }, headers={"Authorization": f"Bearer {token_a}"})
        assert req_res.status_code == 200

        # 3. Bob fetches friends list -> sees pending incoming request from Alice
        bob_friends_res = await ac.get("/api/v1/friends", headers={"Authorization": f"Bearer {token_b}"})
        assert bob_friends_res.status_code == 200
        bob_data = bob_friends_res.json()
        assert len(bob_data["pending_incoming"]) == 1
        friendship_id = bob_data["pending_incoming"][0]["friendship_id"]

        # 4. Bob accepts Alice's friend request
        accept_res = await ac.put(f"/api/v1/friends/{friendship_id}/respond", json={
            "action": "accept"
        }, headers={"Authorization": f"Bearer {token_b}"})
        assert accept_res.status_code == 200

        # 5. Alice sends real message to Bob
        send_msg_res = await ac.post("/api/v1/friends/messages", json={
            "recipient_id": bob_id,
            "text": "Hey Bob! How are your DBMS habits going?"
        }, headers={"Authorization": f"Bearer {token_a}"})
        assert send_msg_res.status_code == 200
        msg_data = send_msg_res.json()
        assert msg_data["text"] == "Hey Bob! How are your DBMS habits going?"
        assert msg_data["is_read"] is False

        # 6. Bob fetches conversation history with Alice -> sees Alice's message
        bob_msgs_res = await ac.get(f"/api/v1/friends/{alice_id}/messages", headers={"Authorization": f"Bearer {token_b}"})
        assert bob_msgs_res.status_code == 200
        bob_msgs = bob_msgs_res.json()
        assert len(bob_msgs) == 1
        assert bob_msgs[0]["text"] == "Hey Bob! How are your DBMS habits going?"

        # 7. Bob marks messages as read
        read_res = await ac.put(f"/api/v1/friends/{alice_id}/messages/read", headers={"Authorization": f"Bearer {token_b}"})
        assert read_res.status_code == 200

        # 8. Bob replies to Alice
        reply_res = await ac.post("/api/v1/friends/messages", json={
            "recipient_id": alice_id,
            "text": "Awesome Alice! Just finished 10 SQL queries!"
        }, headers={"Authorization": f"Bearer {token_b}"})
        assert reply_res.status_code == 200

        # 9. Alice fetches conversation history -> sees both messages in order
        alice_msgs_res = await ac.get(f"/api/v1/friends/{bob_id}/messages", headers={"Authorization": f"Bearer {token_a}"})
        assert alice_msgs_res.status_code == 200
        alice_msgs = alice_msgs_res.json()
        assert len(alice_msgs) == 2
        assert alice_msgs[0]["sender_id"] == alice_id
        assert alice_msgs[1]["sender_id"] == bob_id
        assert alice_msgs[1]["text"] == "Awesome Alice! Just finished 10 SQL queries!"
