// Header Navbar Component
function Navbar({ user, route, notifications, showNotifDropdown, setShowNotifDropdown, onMarkRead, onOpenChat }) {
  const titles = {
    '#dashboard': 'Home Dashboard',
    '#habits': 'My Habits',
    '#calendar': 'Contribution Heatmap',
    '#friends': 'Social & Friends',
    '#leaderboard': 'Global & Friends Rankings',
    '#rewards': 'Rewards & Achievements',
    '#analytics': 'Habit Analytics',
    '#profile': 'User Profile'
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const chatUnread = window.storageService ? window.storageService.getTotalUnreadCount() : 0;

  return (
    <header className="top-navbar">
      <div className="page-title">{titles[route] || 'HabitFlow'}</div>
      <div className="navbar-actions">
        {/* Streak Pill */}
        <div className="stat-pill flame" title="Current Daily Streak">
          <i className="fa-solid fa-fire-flame-curved"></i>
          <span>{user.current_streak} Day Streak</span>
        </div>

        {/* XP Points Pill */}
        <div className="stat-pill points" title="Total Earned XP">
          <i className="fa-solid fa-star"></i>
          <span>{user.total_points} XP</span>
        </div>

        {/* Quick Chat Shortcut Icon */}
        <button 
          className="icon-btn" 
          onClick={onOpenChat} 
          title="Open Messages"
          style={{ position: 'relative' }}
        >
          <i className="fa-solid fa-comments"></i>
          {chatUnread > 0 && <span className="badge-dot" style={{ background: '#EC4899' }}></span>}
        </button>

        {/* Notifications Icon & Dropdown */}
        <div style={{ position: 'relative' }}>
          <button 
            className="icon-btn" 
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            title="Notifications"
          >
            <i className="fa-solid fa-bell"></i>
            {unreadCount > 0 && <span className="badge-dot"></span>}
          </button>

          {showNotifDropdown && (
            <div className="glass-panel" style={{
              position: 'absolute',
              top: '48px',
              right: '0',
              width: '320px',
              maxHeight: '380px',
              overflowY: 'auto',
              zIndex: 200,
              padding: '16px',
              boxShadow: '0 12px 40px rgba(0,0,0,0.6)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontWeight: 700 }}>
                <span>Notifications</span>
                <span style={{ fontSize: '12px', color: '#94A3B8' }}>{unreadCount} unread</span>
              </div>
              {notifications.length === 0 ? (
                <p style={{ fontSize: '13px', color: '#64748B', textAlign: 'center', padding: '16px 0' }}>No notifications yet!</p>
              ) : (
                notifications.map(n => (
                  <div key={n.id} onClick={() => onMarkRead(n.id)} style={{
                    padding: '10px',
                    borderRadius: '8px',
                    background: n.is_read ? 'transparent' : 'rgba(99, 102, 241, 0.12)',
                    marginBottom: '8px',
                    cursor: 'pointer',
                    fontSize: '13px'
                  }}>
                    <p style={{ margin: 0, fontWeight: n.is_read ? 400 : 600 }}>{n.payload?.message || n.type}</p>
                    <span style={{ fontSize: '11px', color: '#64748B' }}>{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

window.Navbar = Navbar;
