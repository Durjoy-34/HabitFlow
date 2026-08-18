import httpx
import sys

BASE_URL = "http://127.0.0.1:8001"

def test_full_live_server_flow():
    print(f"[*] Testing Live Server at {BASE_URL}...")
    
    with httpx.Client(base_url=BASE_URL, timeout=10.0) as client:
        # 1. Verify Frontend static assets
        res = client.get("/")
        assert res.status_code == 200, f"Failed to load index.html: {res.status_code}"
        assert "HabitFlow — Database-Driven Habit Management System" in res.text
        print("[+] Frontend index.html served correctly with DBMS title.")

        res_css = client.get("/static/css/styles.css")
        assert res_css.status_code == 200, f"Failed to load styles.css: {res_css.status_code}"
        assert "--bg-canvas: #F8FAFC;" in res_css.text
        print("[+] Frontend styles.css served with academic light theme tokens.")

        res_js = client.get("/static/js/app.js")
        assert res_js.status_code == 200, f"Failed to load app.js: {res_js.status_code}"
        assert "DatabasePage" in res_js.text
        print("[+] Frontend app.js served with DBMS records explorer and components.")

        # 2. Register Alice
        alice_uname = "alice_db"
        alice_email = "alice@university.edu"
        alice_pass = "password123"
        reg_a = client.post("/api/v1/auth/register", json={
            "username": alice_uname,
            "email": alice_email,
            "password": alice_pass,
            "display_name": "Alice Database"
        })
        if reg_a.status_code == 400: # Already registered
            login_a = client.post("/api/v1/auth/login", json={"email": alice_email, "password": alice_pass})
            assert login_a.status_code == 200, f"Alice login failed: {login_a.text}"
            token_a = login_a.json()["access_token"]
        else:
            assert reg_a.status_code == 200, f"Alice register failed: {reg_a.text}"
            token_a = reg_a.json()["access_token"]
        
        headers_a = {"Authorization": f"Bearer {token_a}"}
        alice_prof = client.get("/api/v1/users/me", headers=headers_a).json()
        alice_id = alice_prof["id"]
        print(f"[+] Alice authenticated (ID: {alice_id}, Status: {alice_prof.get('status')})")

        # 3. Create Habit for Alice
        h_resp = client.post("/api/v1/habits", json={
            "title": "Relational Algebra & SQL Mastery",
            "icon": "📚",
            "category": "study",
            "target_count": 1,
            "color": "#4F46E5"
        }, headers=headers_a)
        assert h_resp.status_code == 201, f"Create habit failed: {h_resp.text}"
        habit_id = h_resp.json()["id"]
        print(f"[+] Created Habit (ID: {habit_id}, Title: 'Relational Algebra & SQL Mastery')")

        # 4. Checkin Habit
        checkin_resp = client.post(f"/api/v1/habits/{habit_id}/checkin", json={
            "progress_count": 1
        }, headers=headers_a)
        assert checkin_resp.status_code == 200, f"Checkin failed: {checkin_resp.text}"
        cdata = checkin_resp.json()
        assert cdata["points_earned"] > 0
        print(f"[+] Checked in habit! Earned {cdata['points_earned']} XP. Streak: {cdata['habit_current_streak']}d")

        # 4.5. Verify Badges Evaluation and Progress
        badges_resp = client.get("/api/v1/rewards/badges", headers=headers_a)
        assert badges_resp.status_code == 200, f"Get badges failed: {badges_resp.text}"
        badges_data = badges_resp.json()
        assert len(badges_data) >= 6
        first_step_badge = next((b for b in badges_data if b["name"] == "First Step"), None)
        assert first_step_badge is not None
        assert first_step_badge["is_unlocked"] is True
        assert first_step_badge["progress_percentage"] == 100.0
        print(f"[+] Badges system verified: 'First Step' unlocked! Total badges: {len(badges_data)}.")

        # 5. Verify DBMS Analytics Summary
        ana_resp = client.get("/api/v1/habits/analytics/summary", headers=headers_a)
        assert ana_resp.status_code == 200, f"Analytics failed: {ana_resp.text}"
        ana_data = ana_resp.json()
        assert ana_data["total_habits"] >= 1
        assert ana_data["completed_today"] >= 1
        assert ana_data["completion_rate"] > 0
        assert ana_data["most_active_habit"] == "Relational Algebra & SQL Mastery"
        assert len(ana_data["weekly_trend"]) == 7
        print(f"[+] DBMS Analytics Summary verified: {ana_data['completed_today']} completed today, {ana_data['completion_rate']}% completion rate, top habit: '{ana_data['most_active_habit']}'")

        # 6. Verify Heatmap
        heat_resp = client.get("/api/v1/habits/calendar/heatmap?days=30", headers=headers_a)
        assert heat_resp.status_code == 200
        heatmap = heat_resp.json()
        assert len(heatmap) >= 30
        print(f"[+] Heatmap data verified: {len(heatmap)} day cells returned.")

        # 7. Verify Database Records Explorer Endpoint
        rec_resp = client.get("/api/v1/habits/db/records", headers=headers_a)
        assert rec_resp.status_code == 200
        recs = rec_resp.json()
        assert recs["total_records"] >= 1
        print(f"[+] Live DBMS Records Explorer returned {recs['total_records']} relational log tuples.")

        # 8. Register Bob
        bob_uname = "bob_db"
        bob_email = "bob@university.edu"
        bob_pass = "password123"
        reg_b = client.post("/api/v1/auth/register", json={
            "username": bob_uname,
            "email": bob_email,
            "password": bob_pass,
            "display_name": "Bob Relational"
        })
        if reg_b.status_code == 400: # Already registered
            login_b = client.post("/api/v1/auth/login", json={"email": bob_email, "password": bob_pass})
            assert login_b.status_code == 200, f"Bob login failed: {login_b.text}"
            token_b = login_b.json()["access_token"]
        else:
            assert reg_b.status_code == 200, f"Bob register failed: {reg_b.text}"
            token_b = reg_b.json()["access_token"]

        headers_b = {"Authorization": f"Bearer {token_b}"}
        bob_prof = client.get("/api/v1/users/me", headers=headers_b).json()
        bob_id = bob_prof["id"]
        print(f"[+] Bob authenticated (ID: {bob_id}, Status: {bob_prof.get('status')})")

        # 9. Test Available / Availability Status Feature (Bug 2 verification)
        status_upd = client.put("/api/v1/users/me", json={"status": "In Focus"}, headers=headers_b)
        assert status_upd.status_code == 200
        assert status_upd.json()["status"] == "In Focus"
        print("[+] Bob updated availability status to 'In Focus' in database.")

        # 10. Alice sends Friend Request to Bob
        req_res = client.post("/api/v1/friends/request", json={
            "username_or_id": bob_uname
        }, headers=headers_a)
        assert req_res.status_code in [200, 400]
        print(f"[+] Alice sent friend request to @{bob_uname}.")

        # 11. Bob fetches friends list -> sees pending incoming request from Alice
        bob_friends = client.get("/api/v1/friends", headers=headers_b).json()
        if len(bob_friends.get('pending_incoming', [])) > 0:
            friendship_id = bob_friends['pending_incoming'][0]['friendship_id']
            accept_res = client.put(f"/api/v1/friends/{friendship_id}/respond", json={"action": "accept"}, headers=headers_b)
            assert accept_res.status_code == 200
            print(f"[+] Bob accepted Alice's friend request (Friendship ID: {friendship_id}).")

        # 12. Verify mutual friendship and dynamic status loading
        alice_friends_final = client.get("/api/v1/friends", headers=headers_a).json()
        bob_entry = next((f for f in alice_friends_final["friends"] if f["user"]["username"] == bob_uname), None)
        assert bob_entry is not None, "Bob not found in Alice's friends list!"
        assert bob_entry["user"]["status"] == "In Focus", f"Expected Bob's status to be 'In Focus', got {bob_entry['user']['status']}"
        print(f"[+] Alice sees Bob's dynamic status badge as '{bob_entry['user']['status']}'!")

        # 13. Test Real Messaging (Bug 1 verification)
        # Alice sends message to Bob
        msg_send = client.post("/api/v1/friends/messages", json={
            "recipient_id": bob_id,
            "text": "Hi Bob! Ready to study normalization?"
        }, headers=headers_a)
        assert msg_send.status_code == 200, f"Alice failed to send message: {msg_send.text}"
        print("[+] Alice successfully sent database message to Bob.")

        # Bob fetches messages with Alice
        bob_msgs_res = client.get(f"/api/v1/friends/{alice_id}/messages", headers=headers_b)
        assert bob_msgs_res.status_code == 200
        bob_msgs = bob_msgs_res.json()
        assert len(bob_msgs) >= 1
        assert any("normalization" in m["text"] for m in bob_msgs)
        print(f"[+] Bob successfully fetched conversation from database with {len(bob_msgs)} message(s)!")

        # Bob marks messages as read
        read_res = client.put(f"/api/v1/friends/{alice_id}/messages/read", headers=headers_b)
        assert read_res.status_code == 200
        print("[+] Bob marked messages from Alice as read.")

        # Bob replies to Alice
        reply_send = client.post("/api/v1/friends/messages", json={
            "recipient_id": alice_id,
            "text": "Yes Alice! Let's do BCNF and 3NF!"
        }, headers=headers_b)
        assert reply_send.status_code == 200
        print("[+] Bob successfully sent reply message to Alice.")

        # Alice fetches messages with Bob
        alice_msgs_res = client.get(f"/api/v1/friends/{bob_id}/messages", headers=headers_a)
        assert alice_msgs_res.status_code == 200
        alice_msgs = alice_msgs_res.json()
        assert len(alice_msgs) >= 2
        print(f"[+] Alice fetched synced conversation with {len(alice_msgs)} message(s)!")

if __name__ == "__main__":
    try:
        test_full_live_server_flow()
        print("\n==========================================")
        print("[SUCCESS] ALL END-TO-END VERIFICATION TESTS PASSED (100%)!")
        print("==========================================")
    except Exception as e:
        print(f"\n[!] Verification failed: {e}")
        sys.exit(1)
