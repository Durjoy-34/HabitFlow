// Dedicated Target User / Friend Profile Modal Component
function FriendProfileModal({ targetUser, currentUser, onClose, onOpenChat, onUnfriend, onSendFriendRequest }) {
  if (!targetUser) return null;

  const targetId = targetUser.id || targetUser.user_id;
  const avatarSrc = targetUser.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${targetUser.username}`;
  const statusStr = targetUser.status || 'Available';

  const getStatusColor = (status) => {
    const s = (status || 'Available').toLowerCase();
    if (s === 'available') return '#10B981';
    if (s === 'busy') return '#EF4444';
    if (s === 'away') return '#F59E0B';
    if (s.includes('focus') || s.includes('study')) return '#4F46E5';
    if (s === 'offline') return '#94A3B8';
    return '#10B981';
  };

  const getStatusClass = (status) => {
    const s = (status || 'Available').toLowerCase();
    if (s === 'available') return 'available';
    if (s === 'busy') return 'busy';
    if (s === 'away') return 'away';
    if (s.includes('focus') || s.includes('study')) return 'focus';
    if (s === 'offline') return 'offline';
    return 'available';
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div 
        className="modal-body" 
        onClick={e => e.stopPropagation()} 
        style={{ maxWidth: '540px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
          <h3 style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
            User Profile
          </h3>
          <button 
            onClick={onClose} 
            style={{
              background: 'var(--bg-card-subtle)',
              border: 'none',
              color: 'var(--text-muted)',
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ position: 'relative', width: '70px', height: '70px', margin: '0 auto 8px auto' }}>
            <img 
              src={avatarSrc} 
              style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary)' }}
            />
            <span style={{
              position: 'absolute',
              bottom: '0',
              right: '0',
              width: '14px',
              height: '14px',
              borderRadius: '50%',
              backgroundColor: getStatusColor(statusStr),
              border: '2px solid #FFFFFF'
            }}></span>
          </div>

          <h4 style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 800, margin: 0, color: 'var(--text-main)' }}>
            {targetUser.display_name || targetUser.username}
          </h4>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>@{targetUser.username}</span>

          <div style={{ marginTop: '8px' }}>
            <span className={`user-status-badge ${getStatusClass(statusStr)}`}>
              <span className={`status-dot ${getStatusClass(statusStr)}`}></span>
              {statusStr}
            </span>
          </div>

          <p style={{ fontSize: '13px', color: 'var(--text-body)', marginTop: '8px', fontStyle: 'italic' }}>
            "{targetUser.bio || 'Tracking daily habits on HabitFlow!'}"
          </p>
        </div>

        <div className="db-stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '20px' }}>
          <div className="db-stat-card" style={{ textAlign: 'center', padding: '10px' }}>
            <div className="label">Level</div>
            <div className="value" style={{ fontSize: '20px' }}>{targetUser.level || 1}</div>
          </div>
          <div className="db-stat-card" style={{ textAlign: 'center', padding: '10px' }}>
            <div className="label">Total XP</div>
            <div className="value" style={{ fontSize: '20px', color: '#D97706' }}>{targetUser.total_points || 0}</div>
          </div>
          <div className="db-stat-card" style={{ textAlign: 'center', padding: '10px' }}>
            <div className="label">Streak</div>
            <div className="value" style={{ fontSize: '20px', color: '#E11D48' }}>{targetUser.current_streak || 0}d</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { onClose(); onOpenChat(targetUser); }}>
            <i className="fa-solid fa-comments"></i> Send Message
          </button>
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

window.FriendProfileModal = FriendProfileModal;
