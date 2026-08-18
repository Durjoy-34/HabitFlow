// Home Dashboard Page Component
function DashboardPage({ user, setUser, showToast }) {
  const [habits, setHabits] = React.useState([]);
  const [analytics, setAnalytics] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  const loadData = async () => {
    try {
      const [habitsData, summary] = await Promise.all([
        window.api.getHabits(false),
        window.api.getAnalyticsSummary().catch(() => null)
      ]);
      setHabits(habitsData);
      setAnalytics(summary);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => { loadData(); }, [user]);

  const handleCheckin = async (habitId) => {
    try {
      const res = await window.api.checkinHabit(habitId, 1);
      showToast(`+${res.points_earned} XP earned! Streak: ${res.habit_current_streak} days 🔥`);
      if (res.unlocked_badges && res.unlocked_badges.length > 0) {
        res.unlocked_badges.forEach(b => showToast(`🏆 Unlocked Badge: ${b.name}!`, 'success'));
      }
      setUser(prev => ({
        ...prev,
        total_points: res.total_points,
        level: res.user_level,
        current_streak: res.user_current_streak
      }));
    } catch (e) {
      showToast(e.message || 'Checkin error', 'error');
    }
    loadData();
  };

  const handleDeleteHabit = async (habitId) => {
    if (!window.confirm('Delete this habit from the database? Associated logs will also be removed.')) return;
    try {
      await window.api.deleteHabit(habitId, true);
      showToast('Habit deleted successfully from database!');
      loadData();
    } catch (e) {
      showToast(e.message || 'Failed to delete habit', 'error');
    }
  };

  const avatarSrc = (user && window.storageService ? window.storageService.getProfilePhoto(user.id) : null) || (user ? user.avatar_url : '') || `https://api.dicebear.com/7.x/bottts/svg?seed=${user ? user.username : 'user'}`;

  return (
    <div>
      {/* Hero Welcome Banner */}
      <div className="glass-panel" style={{ 
        padding: '24px 28px', 
        marginBottom: '24px', 
        background: 'linear-gradient(135deg, #EEF2FF 0%, #FFFFFF 100%)',
        borderColor: '#C7D2FE',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '20px'
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#E0E7FF', color: '#4338CA', padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 700, marginBottom: '8px' }}>
            <i className="fa-solid fa-database"></i> Database-Driven Habit Management System
          </div>
          <h2 style={{ fontFamily: 'Outfit', fontSize: '24px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
            Welcome back, {user.display_name || user.username}! 👋
          </h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px', fontSize: '14px' }}>
            Level {user.level} warrior • {user.total_points} XP • Tracking real-time habit completion in SQL.
          </p>
        </div>

        <div style={{ textAlign: 'center' }}>
          <img 
            src={avatarSrc} 
            alt="User Avatar"
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid var(--primary)',
              boxShadow: 'var(--shadow-card)'
            }}
          />
          <div style={{
            background: '#FEF3C7',
            color: '#B45309',
            fontWeight: 800,
            fontSize: '11px',
            padding: '2px 8px',
            borderRadius: '10px',
            marginTop: '4px'
          }}>
            Lvl {user.level}
          </div>
        </div>
      </div>

      {/* DBMS Analytics KPI Summary Cards */}
      <div className="db-stats-grid">
        <div className="db-stat-card">
          <div className="label"><i className="fa-solid fa-list-check" style={{ color: 'var(--primary)' }}></i> Total Habits</div>
          <div className="value">{analytics ? analytics.total_habits : habits.length}</div>
          <div className="subtext">{analytics ? analytics.active_habits : habits.length} active in database</div>
        </div>

        <div className="db-stat-card">
          <div className="label"><i className="fa-solid fa-check-circle" style={{ color: '#10B981' }}></i> Completed Today</div>
          <div className="value" style={{ color: '#059669' }}>
            {analytics ? analytics.completed_today : habits.filter(h => h.completed_today).length}
          </div>
          <div className="subtext">Daily progress entries</div>
        </div>

        <div className="db-stat-card">
          <div className="label"><i className="fa-solid fa-chart-pie" style={{ color: '#2563EB' }}></i> Completion Rate</div>
          <div className="value" style={{ color: '#2563EB' }}>
            {analytics ? analytics.completion_rate : 0}%
          </div>
          <div className="subtext">SQL aggregate ratio</div>
        </div>

        <div className="db-stat-card">
          <div className="label"><i className="fa-solid fa-fire" style={{ color: '#D97706' }}></i> Active Streak</div>
          <div className="value" style={{ color: '#D97706' }}>
            {user.current_streak || 0}d
          </div>
          <div className="subtext">Longest: {user.longest_streak || user.current_streak || 0}d</div>
        </div>

        <div className="db-stat-card">
          <div className="label"><i className="fa-solid fa-star" style={{ color: '#7C3AED' }}></i> Most Active Habit</div>
          <div className="value" style={{ fontSize: '16px', marginTop: '8px', color: '#7C3AED', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {analytics ? analytics.most_active_habit : 'None'}
          </div>
          <div className="subtext">{analytics ? analytics.most_active_habit_count : 0} total check-ins</div>
        </div>
      </div>

      {/* Today's Habit Checklist */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
        <h3 style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
          Today's Habit Checklist
        </h3>
        <button className="btn btn-primary" onClick={() => window.location.hash = '#habits'}>
          <i className="fa-solid fa-plus"></i> Add New Habit
        </button>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading habit checklist from database...</p>
      ) : habits.length === 0 ? (
        <div className="glass-panel" style={{ padding: '36px', textAlign: 'center' }}>
          <i className="fa-solid fa-clipboard-list" style={{ fontSize: '42px', color: 'var(--primary)', marginBottom: '12px' }}></i>
          <h3 style={{ fontFamily: 'Outfit', color: 'var(--text-main)' }}>No habits created yet!</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '6px' }}>
            Create your first habit to write records to the database and build streaks.
          </p>
          <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => window.location.hash = '#habits'}>
            Create First Habit
          </button>
        </div>
      ) : (
        <div className="habits-grid">
          {habits.map(habit => {
            const isCompleted = Boolean(habit.completed_today);
            return (
              <div key={habit.id} className="habit-card" style={{ '--category-color': habit.color || '#4F46E5' }}>
                <div>
                  <div className="habit-header">
                    <div className="habit-icon-title">
                      <div className="habit-icon">{habit.icon}</div>
                      <div className="habit-title-box">
                        <div className="title">{habit.title}</div>
                        <div className="category-tag">{habit.category}</div>
                      </div>
                    </div>
                    <div className="streak-badge">
                      <i className="fa-solid fa-fire-flame-curved"></i> {habit.current_streak || 0}
                    </div>
                  </div>

                  <div className="habit-progress-bar">
                    <div className="progress-info">
                      <span>Target: {habit.target_count} daily</span>
                      <span>Streak: {habit.current_streak || 0} days</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${isCompleted ? 100 : 0}%` }}></div>
                    </div>
                  </div>
                </div>

                <div className="habit-footer" style={{ gap: '8px' }}>
                  <button 
                    className={`checkin-btn ${isCompleted ? 'completed' : ''}`} 
                    onClick={() => handleCheckin(habit.id)}
                    style={{ flex: 3 }}
                  >
                    <i className="fa-solid fa-circle-check"></i> {isCompleted ? 'Completed! (+10 XP)' : 'Mark Complete (+10 XP)'}
                  </button>
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => handleDeleteHabit(habit.id)}
                    style={{ flex: 1, color: '#EF4444', borderColor: '#FCA5A5', padding: '9px 6px' }}
                    title="Delete Habit"
                  >
                    <i className="fa-solid fa-trash"></i>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

window.DashboardPage = DashboardPage;
