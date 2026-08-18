// Sidebar Navigation Component
function Sidebar({ route, setRoute, user, onLogout }) {
  const userId = user ? user.id : null;
  const [photo, setPhoto] = React.useState(userId ? window.storageService.getProfilePhoto(userId) : null);

  React.useEffect(() => {
    if (!userId) return;
    setPhoto(window.storageService.getProfilePhoto(userId));

    const handlePhotoUpdate = (e) => setPhoto(e.detail);
    window.addEventListener(`habitflow_profile_photo_updated_${userId}`, handlePhotoUpdate);
    return () => window.removeEventListener(`habitflow_profile_photo_updated_${userId}`, handlePhotoUpdate);
  }, [userId]);

  const navItems = [
    { id: '#dashboard', label: 'Dashboard', icon: 'fa-table-cells-large' },
    { id: '#habits', label: 'My Habits', icon: 'fa-check-double' },
    { id: '#calendar', label: 'Heatmap Calendar', icon: 'fa-calendar-days' },
    { id: '#friends', label: 'Friends & Social', icon: 'fa-user-group' },
    { id: '#leaderboard', label: 'Leaderboard', icon: 'fa-ranking-star' },
    { id: '#rewards', label: 'Rewards Store', icon: 'fa-store' },
    { id: '#analytics', label: 'SQL Analytics', icon: 'fa-chart-line' },
    { id: '#database', label: 'Database Records', icon: 'fa-database' },
    { id: '#profile', label: 'Profile', icon: 'fa-user' }
  ];

  const avatarSrc = photo || (user ? user.avatar_url : '') || `https://api.dicebear.com/7.x/bottts/svg?seed=${user ? user.username : 'user'}`;
  const userStatus = user ? (user.status || 'Available') : 'Available';

  const getStatusColor = (status) => {
    const s = (status || 'Available').toLowerCase();
    if (s === 'available') return '#10B981';
    if (s === 'busy') return '#EF4444';
    if (s === 'away') return '#F59E0B';
    if (s.includes('focus') || s.includes('study')) return '#4F46E5';
    if (s === 'offline') return '#94A3B8';
    return '#10B981';
  };

  return (
    <aside className="sidebar">
      <div className="brand-logo" onClick={() => window.location.hash = '#dashboard'} style={{ cursor: 'pointer' }}>
        <div className="brand-icon">
          <i className="fa-solid fa-fire-flame-curved"></i>
        </div>
        <div>
          <div>HabitFlow</div>
          <div className="brand-tagline">DBMS Edition</div>
        </div>
      </div>

      <ul className="nav-list">
        {navItems.map(item => (
          <li key={item.id} className={`nav-item ${route === item.id ? 'active' : ''}`}>
            <button onClick={() => window.location.hash = item.id}>
              <i className={`fa-solid ${item.icon}`} style={{ width: '18px', textAlign: 'center' }}></i>
              <span>{item.label}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="sidebar-footer">
        <div 
          style={{ position: 'relative', cursor: 'pointer' }} 
          onClick={() => window.location.hash = '#profile'}
          title={`Status: ${userStatus} (Click to edit profile)`}
        >
          <img src={avatarSrc} className="user-avatar-sm" alt="avatar" style={{ objectFit: 'cover' }} />
          <span style={{
            position: 'absolute',
            bottom: '0',
            right: '0',
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            backgroundColor: getStatusColor(userStatus),
            border: '2px solid #FFFFFF'
          }}></span>
        </div>

        <div className="user-info-sm" onClick={() => window.location.hash = '#profile'} style={{ cursor: 'pointer' }}>
          <div className="name">{user ? (user.display_name || user.username) : ''}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '11px', color: getStatusColor(userStatus), fontWeight: 700 }}>
              ● {userStatus}
            </span>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>• Lvl {user ? user.level : 1}</span>
          </div>
        </div>

        <button onClick={onLogout} title="Logout" style={{ background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '6px' }}>
          <i className="fa-solid fa-right-from-bracket"></i>
        </button>
      </div>
    </aside>
  );
}

window.Sidebar = Sidebar;
