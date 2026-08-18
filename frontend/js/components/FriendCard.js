// Friend Card Component with Target User Stats & Dynamic Availability Status
function FriendCard({ friend, onViewProfile, onOpenChat, onUnfriend }) {
  const [showMenu, setShowMenu] = React.useState(false);
  
  const targetUser = friend.user || friend;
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
    <div className="friend-card">
      <div style={{ position: 'absolute', top: '12px', right: '12px' }}>
        <button 
          onClick={() => setShowMenu(!showMenu)} 
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
            padding: '4px 6px',
            fontSize: '15px'
          }}
          title="Options"
        >
          <i className="fa-solid fa-ellipsis-vertical"></i>
        </button>

        {showMenu && (
          <div style={{
            position: 'absolute',
            top: '22px',
            right: '0',
            background: '#FFFFFF',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            padding: '4px 0',
            boxShadow: 'var(--shadow-card-hover)',
            zIndex: 10,
            width: '130px'
          }}>
            <button 
              onClick={() => { setShowMenu(false); onViewProfile(targetUser); }} 
              style={{
                width: '100%',
                padding: '7px 12px',
                textAlign: 'left',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-main)',
                fontSize: '12px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <i className="fa-solid fa-user"></i> View Profile
            </button>
            <button 
              onClick={() => { setShowMenu(false); onUnfriend(targetUser); }} 
              style={{
                width: '100%',
                padding: '7px 12px',
                textAlign: 'left',
                background: 'transparent',
                border: 'none',
                color: '#EF4444',
                fontSize: '12px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <i className="fa-solid fa-user-minus"></i> Unfriend
            </button>
          </div>
        )}
      </div>

      <div style={{ textAlign: 'center', marginTop: '4px' }}>
        <div style={{ position: 'relative', width: '56px', height: '56px', margin: '0 auto 10px auto' }}>
          <img 
            src={avatarSrc} 
            alt={targetUser.username} 
            style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary)' }}
          />
          <span style={{
            position: 'absolute',
            bottom: '0',
            right: '0',
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            backgroundColor: getStatusColor(statusStr),
            border: '2px solid #FFFFFF'
          }} title={`Status: ${statusStr}`}></span>
        </div>

        <h4 style={{ fontFamily: 'Outfit', fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
          {targetUser.display_name || targetUser.username}
        </h4>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>@{targetUser.username}</span>

        {/* Dynamic Availability Status Badge */}
        <div style={{ marginTop: '6px' }}>
          <span className={`user-status-badge ${getStatusClass(statusStr)}`}>
            <span className={`status-dot ${getStatusClass(statusStr)}`}></span>
            {statusStr}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', margin: '8px 0', fontSize: '11px' }}>
          <span style={{ background: '#EEF2FF', color: '#4F46E5', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
            Lvl {targetUser.level || 1}
          </span>
          <span style={{ background: '#FEF3C7', color: '#B45309', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
            {targetUser.total_points || 0} XP
          </span>
        </div>

        <div style={{ 
          background: '#FFF1F2', 
          border: '1px solid #FECDD3',
          borderRadius: '8px',
          padding: '4px 10px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          fontSize: '12px',
          fontWeight: 700,
          color: '#E11D48'
        }}>
          <i className="fa-solid fa-fire-flame-curved"></i>
          <span>{targetUser.current_streak || 0} Day Streak</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '6px', marginTop: '14px' }}>
        <button 
          className="btn btn-primary" 
          onClick={() => onOpenChat(targetUser)}
          style={{ flex: 1, padding: '7px', fontSize: '12px' }}
        >
          <i className="fa-solid fa-comment"></i> Message
        </button>
        <button 
          className="btn btn-secondary" 
          onClick={() => onViewProfile(targetUser)}
          style={{ flex: 1, padding: '7px', fontSize: '12px' }}
        >
          <i className="fa-solid fa-user"></i> Profile
        </button>
      </div>
    </div>
  );
}

window.FriendCard = FriendCard;
