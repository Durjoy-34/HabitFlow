// Centralized API Client for HabitFlow
const API_BASE = '/api/v1';

class ApiClient {
  constructor() {
    this.token = localStorage.getItem('access_token');
    this.refreshToken = localStorage.getItem('refresh_token');
  }

  setTokens(access, refresh) {
    this.token = access;
    this.refreshToken = refresh;
    if (access) localStorage.setItem('access_token', access);
    else localStorage.removeItem('access_token');

    if (refresh) localStorage.setItem('refresh_token', refresh);
    else localStorage.removeItem('refresh_token');
  }

  logout() {
    this.setTokens(null, null);
    window.location.hash = '#login';
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    let response = await fetch(url, { ...options, headers });

    // Handle 401 Unauthorized token refresh
    if (response.status === 401 && this.refreshToken && !options._retry) {
      options._retry = true;
      const refreshSuccess = await this.doRefreshToken();
      if (refreshSuccess) {
        headers['Authorization'] = `Bearer ${this.token}`;
        response = await fetch(url, { ...options, headers });
      } else {
        this.logout();
        throw new Error('Session expired. Please log in again.');
      }
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const errMessage = data.detail || 'An unexpected error occurred';
      throw new Error(errMessage);
    }
    return data;
  }

  async doRefreshToken() {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh?refresh_token=${encodeURIComponent(this.refreshToken)}`, {
        method: 'POST'
      });
      if (res.ok) {
        const data = await res.json();
        this.setTokens(data.access_token, data.refresh_token);
        return true;
      }
    } catch (e) {
      console.error("Refresh token error:", e);
    }
    return false;
  }

  // --- Auth API ---
  async register(username, email, password, display_name) {
    const res = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password, display_name })
    });
    this.setTokens(res.access_token, res.refresh_token);
    return res;
  }

  async login(email, password) {
    const res = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    this.setTokens(res.access_token, res.refresh_token);
    return res;
  }

  async resetPassword(email, new_password) {
    return await this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, new_password })
    });
  }

  // --- User API ---
  async getMe() {
    return await this.request('/users/me');
  }

  async updateMe(userData) {
    return await this.request('/users/me', {
      method: 'PUT',
      body: JSON.stringify(userData)
    });
  }

  async searchUsers(query) {
    return await this.request(`/users/search?q=${encodeURIComponent(query)}`);
  }

  async getUser(userId) {
    return await this.request(`/users/${userId}`);
  }

  // --- Habits API ---
  async getHabits(includeArchived = false, category = null) {
    let ep = `/habits?include_archived=${includeArchived}`;
    if (category) ep += `&category=${encodeURIComponent(category)}`;
    return await this.request(ep);
  }

  async createHabit(habitData) {
    return await this.request('/habits', {
      method: 'POST',
      body: JSON.stringify(habitData)
    });
  }

  async updateHabit(habitId, habitData) {
    return await this.request(`/habits/${habitId}`, {
      method: 'PUT',
      body: JSON.stringify(habitData)
    });
  }

  async deleteHabit(habitId, hardDelete = false) {
    return await this.request(`/habits/${habitId}?hard_delete=${hardDelete}`, {
      method: 'DELETE'
    });
  }

  async checkinHabit(habitId, progressCount = 1, logDate = null) {
    return await this.request(`/habits/${habitId}/checkin`, {
      method: 'POST',
      body: JSON.stringify({ progress_count: progressCount, log_date: logDate })
    });
  }

  async getCalendarHeatmap(habitId = null, days = 365) {
    let ep = `/habits/calendar/heatmap?days=${days}`;
    if (habitId) ep += `&habit_id=${habitId}`;
    return await this.request(ep);
  }

  async getCategories() {
    return await this.request('/habits/categories');
  }

  async getAnalyticsSummary() {
    return await this.request('/habits/analytics/summary');
  }

  async getDbRecords(limit = 50) {
    return await this.request(`/habits/db/records?limit=${limit}`);
  }

  // --- Friends API ---
  async getFriends() {
    return await this.request('/friends');
  }

  async sendFriendRequest(usernameOrId) {
    return await this.request('/friends/request', {
      method: 'POST',
      body: JSON.stringify({ username_or_id: String(usernameOrId) })
    });
  }

  async respondFriendRequest(friendshipId, action) {
    return await this.request(`/friends/${friendshipId}/respond`, {
      method: 'PUT',
      body: JSON.stringify({ action })
    });
  }

  async removeFriend(friendId) {
    return await this.request(`/friends/${friendId}`, {
      method: 'DELETE'
    });
  }

  async getFriendActivity() {
    return await this.request('/friends/feed');
  }

  async sendMessage(recipientId, text) {
    return await this.request('/friends/messages', {
      method: 'POST',
      body: JSON.stringify({ recipient_id: Number(recipientId), text: String(text) })
    });
  }

  async getMessages(friendId) {
    return await this.request(`/friends/${friendId}/messages`);
  }

  async markMessagesRead(friendId) {
    return await this.request(`/friends/${friendId}/messages/read`, {
      method: 'PUT'
    });
  }


  // --- Leaderboard API ---
  async getGlobalLeaderboard(period = 'all_time') {
    return await this.request(`/leaderboard/global?period=${period}`);
  }

  async getFriendsLeaderboard(period = 'all_time') {
    return await this.request(`/leaderboard/friends?period=${period}`);
  }

  // --- Rewards & Badges API ---
  async getRewards() {
    return await this.request('/rewards');
  }

  async getBadges() {
    return await this.request('/rewards/badges');
  }

  async redeemReward(rewardId) {
    return await this.request(`/rewards/${rewardId}/redeem`, {
      method: 'POST'
    });
  }

  // --- Notifications API ---
  async getNotifications() {
    return await this.request('/notifications');
  }

  async markNotificationRead(notifId) {
    return await this.request(`/notifications/${notifId}/read`, {
      method: 'PUT'
    });
  }

  async markAllNotificationsRead() {
    return await this.request('/notifications/read-all', {
      method: 'PUT'
    });
  }
}

window.api = new ApiClient();
