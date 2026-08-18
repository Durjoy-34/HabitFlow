// HabitFlow LocalStorage & User Isolation Service
// Enforces strict per-userId data isolation, message history symmetry, and real statistics calculation

class StorageService {
  // Helper to normalize user IDs
  normalizeId(id) {
    return String(id);
  }

  // --- Profile Photo Storage (Strictly Scoped by userId) ---
  getProfilePhoto(userId) {
    if (!userId) return null;
    return localStorage.getItem(`habitflow_photo_${this.normalizeId(userId)}`) || null;
  }

  saveProfilePhoto(userId, base64Data) {
    if (!userId) return;
    const normId = this.normalizeId(userId);
    localStorage.setItem(`habitflow_photo_${normId}`, base64Data);
    window.dispatchEvent(new CustomEvent(`habitflow_profile_photo_updated_${normId}`, { detail: base64Data }));
    window.dispatchEvent(new CustomEvent('habitflow_global_avatar_update', { detail: { userId: normId, photo: base64Data } }));
  }

  removeProfilePhoto(userId) {
    if (!userId) return;
    const normId = this.normalizeId(userId);
    localStorage.removeItem(`habitflow_photo_${normId}`);
    window.dispatchEvent(new CustomEvent(`habitflow_profile_photo_updated_${normId}`, { detail: null }));
    window.dispatchEvent(new CustomEvent('habitflow_global_avatar_update', { detail: { userId: normId, photo: null } }));
  }

  // --- User-Specific Extended Profile Data ---
  getUserProfileData(userId) {
    if (!userId) return null;
    const raw = localStorage.getItem(`habitflow_profile_${this.normalizeId(userId)}`);
    return raw ? JSON.parse(raw) : null;
  }

  saveUserProfileData(userId, profileData) {
    if (!userId) return;
    const normId = this.normalizeId(userId);
    const existing = this.getUserProfileData(normId) || {};
    const updated = { ...existing, ...profileData, id: normId };
    localStorage.setItem(`habitflow_profile_${normId}`, JSON.stringify(updated));
    return updated;
  }

  // --- User-Specific Habits Storage ---
  getUserHabits(userId) {
    if (!userId) return [];
    const raw = localStorage.getItem(`habitflow_habits_${this.normalizeId(userId)}`);
    const habits = raw ? JSON.parse(raw) : [];
    const todayStr = new Date().toISOString().split('T')[0];
    return habits.map(h => ({
      ...h,
      completed_today: h.last_completed_date === todayStr
    }));
  }

  saveUserHabits(userId, habits) {
    if (!userId) return;
    localStorage.setItem(`habitflow_habits_${this.normalizeId(userId)}`, JSON.stringify(habits));
  }

  addUserHabit(userId, habitObj) {
    const habits = this.getUserHabits(userId);
    const newHabit = {
      id: habitObj.id || Date.now(),
      user_id: this.normalizeId(userId),
      title: habitObj.title,
      icon: habitObj.icon || '✨',
      category: habitObj.category || 'custom',
      color: habitObj.color || '#6366F1',
      target_count: habitObj.target_count || 1,
      current_streak: habitObj.current_streak || 0,
      longest_streak: habitObj.longest_streak || 0,
      is_archived: false,
      completed_today: false,
      last_completed_date: null,
      created_at: new Date().toISOString()
    };
    habits.push(newHabit);
    this.saveUserHabits(userId, habits);
    return newHabit;
  }

  // Complete a habit check-in
  checkinHabit(userId, habitId) {
    const habits = this.getUserHabits(userId);
    const habit = habits.find(h => String(h.id) === String(habitId));
    if (!habit) return null;

    const todayStr = new Date().toISOString().split('T')[0];
    const isAlreadyCompleted = habit.last_completed_date === todayStr;

    let pointsEarned = 0;
    if (!isAlreadyCompleted) {
      habit.current_streak = (habit.current_streak || 0) + 1;
      if (habit.current_streak > (habit.longest_streak || 0)) {
        habit.longest_streak = habit.current_streak;
      }
      habit.completed_today = true;
      habit.last_completed_date = todayStr;

      pointsEarned = 10 + Math.min(habit.current_streak, 30);
      this.saveUserHabits(userId, habits);

      // Save log entry
      const logs = this.getUserLogs(userId);
      const newLog = {
        id: Date.now(),
        habit_id: habit.id,
        habit_title: habit.title,
        habit_icon: habit.icon,
        user_id: this.normalizeId(userId),
        log_date: todayStr,
        points_earned: pointsEarned,
        created_at: new Date().toISOString()
      };
      logs.push(newLog);
      this.saveUserLogs(userId, logs);

      // Update User Profile total points and level
      const normId = this.normalizeId(userId);
      const profile = this.getUserProfileData(normId) || {};
      const currentPts = (typeof profile.total_points === 'number') ? profile.total_points : (this.getUserLogs(normId).length * 10);
      const newTotalPoints = currentPts + pointsEarned;
      const newLevel = Math.max(1, Math.floor(Math.sqrt(newTotalPoints / 50)) + 1);

      this.saveUserProfileData(normId, { total_points: newTotalPoints, level: newLevel });

      return {
        habit,
        points_earned: pointsEarned,
        total_points: newTotalPoints,
        user_level: newLevel,
        user_current_streak: habit.current_streak
      };
    } else {
      const normId = this.normalizeId(userId);
      const profile = this.getUserProfileData(normId) || {};
      const totalPoints = profile.total_points || 0;
      const level = Math.max(1, Math.floor(Math.sqrt(totalPoints / 50)) + 1);

      return {
        habit,
        points_earned: 0,
        total_points: totalPoints,
        user_level: level,
        user_current_streak: habit.current_streak
      };
    }
  }

  redeemUserReward(userId, reward) {
    if (!userId || !reward) return null;
    const normId = this.normalizeId(userId);
    const profile = this.getUserProfileData(normId) || {};
    const totalPoints = (typeof profile.total_points === 'number') ? profile.total_points : 0;

    if (totalPoints < reward.cost_points) {
      throw new Error(`Not enough points. Need ${reward.cost_points} XP, but you have ${totalPoints} XP.`);
    }

    const newTotalPoints = totalPoints - reward.cost_points;
    const newLevel = Math.max(1, Math.floor(Math.sqrt(newTotalPoints / 50)) + 1);
    this.saveUserProfileData(normId, { total_points: newTotalPoints, level: newLevel });

    return {
      message: `Successfully redeemed '${reward.name}'!`,
      remaining_points: newTotalPoints,
      user_level: newLevel
    };
  }

  // DELETE HABIT (Works for active or completed habits!)
  deleteUserHabit(userId, habitId) {
    if (!userId || !habitId) return;
    const normUserId = this.normalizeId(userId);
    const normHabitId = String(habitId);

    // 1. Remove from habit list
    let habits = this.getUserHabits(normUserId);
    habits = habits.filter(h => String(h.id) !== normHabitId);
    this.saveUserHabits(normUserId, habits);

    // 2. Remove associated check-in logs
    let logs = this.getUserLogs(normUserId);
    logs = logs.filter(l => String(l.habit_id) !== normHabitId);
    this.saveUserLogs(normUserId, logs);

    return habits;
  }

  // --- User Check-in Logs Storage ---
  getUserLogs(userId) {
    if (!userId) return [];
    const raw = localStorage.getItem(`habitflow_logs_${this.normalizeId(userId)}`);
    return raw ? JSON.parse(raw) : [];
  }

  saveUserLogs(userId, logs) {
    if (!userId) return;
    localStorage.setItem(`habitflow_logs_${this.normalizeId(userId)}`, JSON.stringify(logs));
  }

  // --- Real Target User Statistics Calculation ---
  getRealUserStats(userId, userInfo = {}) {
    const normId = this.normalizeId(userId);
    const habits = this.getUserHabits(normId);
    const logs = this.getUserLogs(normId);
    const profile = this.getUserProfileData(normId) || {};
    const todayStr = new Date().toISOString().split('T')[0];

    const activeHabits = habits.filter(h => !h.is_archived);
    const publicHabits = activeHabits;
    
    // Streaks calculation from user's habits
    let currentStreak = profile.current_streak || 0;
    let longestStreak = profile.longest_streak || 0;

    habits.forEach(h => {
      if ((h.current_streak || 0) > currentStreak) currentStreak = h.current_streak;
      if ((h.longest_streak || 0) > longestStreak) longestStreak = h.longest_streak;
    });

    const totalCompletions = logs.length;

    // Determine total points with profile priority
    let totalPoints = 0;
    if (typeof profile.total_points === 'number') {
      totalPoints = profile.total_points;
    } else if (typeof userInfo.total_points === 'number' && userInfo.total_points > 0) {
      totalPoints = userInfo.total_points;
    } else {
      totalPoints = totalCompletions * 10;
    }

    const level = Math.max(1, Math.floor(Math.sqrt(totalPoints / 50)) + 1);

    // Completion rate calculation: completed today vs total active habits
    let completionRate = 100;
    if (activeHabits.length > 0) {
      const completedTodayCount = activeHabits.filter(h => h.last_completed_date === todayStr || h.completed_today).length;
      completionRate = Math.round((completedTodayCount / activeHabits.length) * 100);
    } else if (totalCompletions === 0) {
      completionRate = 0;
    }

    const photo = this.getProfilePhoto(normId) || userInfo.avatar_url || profile.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${userInfo.username || normId}`;

    return {
      id: normId,
      username: userInfo.username || profile.username || `user_${normId}`,
      display_name: userInfo.display_name || profile.display_name || userInfo.username || `User ${normId}`,
      avatar_url: photo,
      bio: profile.bio || userInfo.bio || 'Building awesome habits on HabitFlow!',
      level: level,
      total_points: totalPoints,
      current_streak: currentStreak,
      longest_streak: longestStreak,
      total_completions: totalCompletions,
      completion_rate: completionRate,
      public_habits: publicHabits,
      recent_activity: logs.slice(-5).reverse().map(l => ({
        id: l.id,
        text: `Completed '${l.habit_title}' ${l.habit_icon || ''} (+${l.points_earned || 10} XP)`,
        time: new Date(l.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }))
    };
  }

  // --- Symmetrical Messaging System (NO AUTO REPLIES / NO FAKE MESSAGES) ---
  getConversationKey(userA, userB) {
    const idA = String(userA);
    const idB = String(userB);
    return idA < idB ? `conv_${idA}_${idB}` : `conv_${idB}_${idA}`;
  }

  getMessagesBetween(userA, userB) {
    if (!userA || !userB) return [];
    const key = this.getConversationKey(userA, userB);
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  }

  sendMessage(senderId, recipientId, text) {
    if (!senderId || !recipientId || !text.trim()) return null;
    const normSender = String(senderId);
    const normRecipient = String(recipientId);

    // Verify friendship exists before allowing message
    if (!this.areFriends(normSender, normRecipient)) {
      throw new Error('You must be friends with this user to send messages.');
    }

    const key = this.getConversationKey(normSender, normRecipient);
    const messages = this.getMessagesBetween(normSender, normRecipient);

    const newMsg = {
      id: 'm_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      sender_id: normSender,
      recipient_id: normRecipient,
      text: text.trim(),
      timestamp: new Date().toISOString(),
      is_read: false
    };

    messages.push(newMsg);
    localStorage.setItem(key, JSON.stringify(messages));

    // Dispatch message update event
    window.dispatchEvent(new CustomEvent('habitflow_messages_updated', {
      detail: { senderId: normSender, recipientId: normRecipient, key }
    }));

    return newMsg;
  }

  markMessagesRead(currentUserId, otherUserId) {
    if (!currentUserId || !otherUserId) return;
    const normCurr = String(currentUserId);
    const normOther = String(otherUserId);
    const key = this.getConversationKey(normCurr, normOther);
    const messages = this.getMessagesBetween(normCurr, normOther);
    let updated = false;

    messages.forEach(m => {
      if (String(m.recipient_id) === normCurr && !m.is_read) {
        m.is_read = true;
        updated = true;
      }
    });

    if (updated) {
      localStorage.setItem(key, JSON.stringify(messages));
      window.dispatchEvent(new CustomEvent('habitflow_messages_updated'));
    }
  }

  getUnreadCount(currentUserId, otherUserId) {
    const messages = this.getMessagesBetween(currentUserId, otherUserId);
    const normCurr = String(currentUserId);
    return messages.filter(m => String(m.recipient_id) === normCurr && !m.is_read).length;
  }

  // --- Friendship State & Unfriend / Re-friend Logic ---
  getFriendshipStatus(userA, userB) {
    const normA = String(userA);
    const normB = String(userB);
    if (normA === normB) return 'self';

    const raw = localStorage.getItem('habitflow_friendships');
    const friendships = raw ? JSON.parse(raw) : [];

    const existing = friendships.find(f => 
      (String(f.user1) === normA && String(f.user2) === normB) ||
      (String(f.user1) === normB && String(f.user2) === normA)
    );

    if (!existing) return 'not_friends';
    return existing.status; // 'accepted' | 'pending' (with requester)
  }

  areFriends(userA, userB) {
    return this.getFriendshipStatus(userA, userB) === 'accepted';
  }

  getFriendsList(userId) {
    if (!userId) return [];
    const normId = String(userId);
    const raw = localStorage.getItem('habitflow_friendships');
    const friendships = raw ? JSON.parse(raw) : [];

    const friendIds = [];
    friendships.forEach(f => {
      if (f.status === 'accepted') {
        if (String(f.user1) === normId) friendIds.push(String(f.user2));
        else if (String(f.user2) === normId) friendIds.push(String(f.user1));
      }
    });

    // Return friend profile data for each friend ID
    return friendIds.map(fId => this.getRealUserStats(fId));
  }

  sendFriendRequest(requesterId, addresseeId) {
    const normReq = String(requesterId);
    const normAddr = String(addresseeId);
    if (normReq === normAddr) throw new Error('Cannot add yourself as a friend');

    const raw = localStorage.getItem('habitflow_friendships');
    let friendships = raw ? JSON.parse(raw) : [];

    // Remove any old/stale records between these two users completely first!
    friendships = friendships.filter(f => 
      !( (String(f.user1) === normReq && String(f.user2) === normAddr) ||
         (String(f.user1) === normAddr && String(f.user2) === normReq) )
    );

    friendships.push({
      user1: normReq,
      user2: normAddr,
      requester: normReq,
      status: 'pending',
      created_at: new Date().toISOString()
    });

    localStorage.setItem('habitflow_friendships', JSON.stringify(friendships));
    window.dispatchEvent(new CustomEvent('habitflow_friends_updated'));
    return { status: 'pending' };
  }

  acceptFriendRequest(userA, userB) {
    const normA = String(userA);
    const normB = String(userB);
    const raw = localStorage.getItem('habitflow_friendships');
    let friendships = raw ? JSON.parse(raw) : [];

    const existing = friendships.find(f => 
      (String(f.user1) === normA && String(f.user2) === normB) ||
      (String(f.user1) === normB && String(f.user2) === normA)
    );

    if (existing) {
      existing.status = 'accepted';
    } else {
      friendships.push({ user1: normA, user2: normB, requester: normA, status: 'accepted' });
    }

    localStorage.setItem('habitflow_friendships', JSON.stringify(friendships));
    window.dispatchEvent(new CustomEvent('habitflow_friends_updated'));
  }

  // UNFRIEND FLOW: Completely removes friendship entry so status resets to 'not_friends'
  unfriend(userA, userB) {
    const normA = String(userA);
    const normB = String(userB);
    const raw = localStorage.getItem('habitflow_friendships');
    let friendships = raw ? JSON.parse(raw) : [];

    // Completely remove friendship record between userA and userB
    friendships = friendships.filter(f => 
      !( (String(f.user1) === normA && String(f.user2) === normB) ||
         (String(f.user1) === normB && String(f.user2) === normA) )
    );

    localStorage.setItem('habitflow_friendships', JSON.stringify(friendships));
    window.dispatchEvent(new CustomEvent('habitflow_friends_updated'));
    return true;
  }
}

window.storageService = new StorageService();
