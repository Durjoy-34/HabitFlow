const { useState, useEffect, useRef, useCallback } = React;

// --- Helper: Dynamic User Status Styling ---
function getStatusColor(status) {
  const s = (status || 'Available').toLowerCase();
  if (s === 'available') return '#10B981';
  if (s === 'busy') return '#EF4444';
  if (s === 'away') return '#F59E0B';
  if (s.includes('focus') || s.includes('study')) return '#4F46E5';
  if (s === 'offline') return '#94A3B8';
  return '#10B981';
}

function getStatusClass(status) {
  const s = (status || 'Available').toLowerCase();
  if (s === 'available') return 'available';
  if (s === 'busy') return 'busy';
  if (s === 'away') return 'away';
  if (s.includes('focus') || s.includes('study')) return 'focus';
  if (s === 'offline') return 'offline';
  return 'available';
}

// --- 1. Toast Component ---
function Toast({ toast }) {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div style={{
      position: 'fixed',
      top: '24px',
      right: '24px',
      zIndex: 99999,
      background: isError ? '#EF4444' : '#10B981',
      color: '#FFFFFF',
      padding: '12px 20px',
      borderRadius: '10px',
      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15)',
      fontWeight: 600,
      fontSize: '14px',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      animation: 'slideInRight 0.25s ease-out'
    }}>
      <i className={isError ? "fa-solid fa-triangle-exclamation" : "fa-solid fa-circle-check"}></i>
      <span>{toast.message}</span>
    </div>
  );
}

// --- 2. Sidebar Component ---
function Sidebar({ route, setRoute, user, onLogout }) {
  const userId = user ? user.id : null;
  const [photo, setPhoto] = useState(userId ? window.storageService.getProfilePhoto(userId) : null);

  useEffect(() => {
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

// --- 3. Navbar Component ---
function Navbar({ user, route, notifications, showNotifDropdown, setShowNotifDropdown, onMarkRead, onOpenChat }) {
  const titles = {
    '#dashboard': 'Dashboard & Overview',
    '#habits': 'Habit Management',
    '#calendar': 'Database Contribution Heatmap',
    '#friends': 'Social Network & Friends',
    '#leaderboard': 'Global & Friends Rankings',
    '#rewards': 'Rewards & Achievements',
    '#analytics': 'Relational Database Analytics',
    '#database': 'DBMS Relational Records Explorer',
    '#profile': 'User Profile Settings'
  };

  const unreadCount = notifications ? notifications.filter(n => !n.is_read).length : 0;

  return (
    <header className="top-navbar">
      <div className="page-title">{titles[route] || 'HabitFlow'}</div>
      <div className="navbar-actions">
        {/* Streak Pill */}
        <div className="stat-pill flame" title="Current Daily Streak">
          <i className="fa-solid fa-fire-flame-curved" style={{ color: '#D97706' }}></i>
          <span>{user ? user.current_streak : 0} Day Streak</span>
        </div>

        {/* XP Points Pill */}
        <div className="stat-pill points" title="Total Earned XP">
          <i className="fa-solid fa-star" style={{ color: '#059669' }}></i>
          <span>{user ? user.total_points : 0} XP</span>
        </div>

        {/* Quick Chat Shortcut */}
        <button 
          className="icon-btn" 
          onClick={onOpenChat} 
          title="Open Messages"
        >
          <i className="fa-solid fa-comments"></i>
        </button>

        {/* Notifications Dropdown */}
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
              top: '46px',
              right: '0',
              width: '320px',
              maxHeight: '380px',
              overflowY: 'auto',
              zIndex: 200,
              padding: '16px',
              boxShadow: 'var(--shadow-modal)',
              background: '#FFFFFF'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontWeight: 700 }}>
                <span style={{ color: 'var(--text-main)' }}>Notifications</span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{unreadCount} unread</span>
              </div>
              {(!notifications || notifications.length === 0) ? (
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', textAlign: 'center', padding: '16px 0' }}>No notifications yet!</p>
              ) : (
                notifications.map(n => (
                  <div key={n.id} onClick={() => onMarkRead(n.id)} style={{
                    padding: '10px',
                    borderRadius: '8px',
                    background: n.is_read ? '#F8FAFC' : '#EEF2FF',
                    marginBottom: '8px',
                    cursor: 'pointer',
                    fontSize: '13px',
                    border: '1px solid ' + (n.is_read ? '#E2E8F0' : '#C7D2FE')
                  }}>
                    <p style={{ margin: 0, fontWeight: n.is_read ? 400 : 600, color: 'var(--text-main)' }}>{n.payload?.message || n.type}</p>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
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

// --- 4. FriendCard Component ---
function FriendCard({ friend, onViewProfile, onOpenChat, onUnfriend }) {
  const [showMenu, setShowMenu] = useState(false);
  
  const targetUser = friend.user || friend;
  const avatarSrc = targetUser.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${targetUser.username}`;
  const statusStr = targetUser.status || 'Available';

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

// --- 5. FriendProfileModal Component ---
function FriendProfileModal({ targetUser, currentUser, onClose, onOpenChat, onUnfriend, onSendFriendRequest }) {
  if (!targetUser) return null;

  const targetId = targetUser.id || targetUser.user_id;
  const avatarSrc = targetUser.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${targetUser.username}`;
  const statusStr = targetUser.status || 'Available';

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

// --- 6. ChatModal Component (Database-Driven Messaging Engine) ---
function ChatModal({ activeFriend, friends, user, onClose, onViewFriendProfile, onUnfriend }) {
  const [selectedFriend, setSelectedFriend] = useState(activeFriend || (friends && friends.length > 0 ? (friends[0].user || friends[0]) : null));
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (activeFriend) setSelectedFriend(activeFriend.user || activeFriend);
  }, [activeFriend]);

  const currentUserId = user ? user.id : null;
  const selectedFriendId = selectedFriend ? (selectedFriend.id || selectedFriend.user_id) : null;

  // Real Database Message Loader
  const loadMessages = useCallback(async () => {
    if (!currentUserId || !selectedFriendId) return;
    try {
      const msgs = await window.api.getMessages(selectedFriendId);
      setMessages(msgs || []);
      // Mark messages as read in database
      await window.api.markMessagesRead(selectedFriendId).catch(() => null);
    } catch (e) {
      console.error("Error loading messages from database:", e);
    }
  }, [currentUserId, selectedFriendId]);

  // Periodic polling for active conversation (real-time chat sync)
  useEffect(() => {
    loadMessages();
    const interval = setInterval(() => {
      loadMessages();
    }, 3000);
    return () => clearInterval(interval);
  }, [loadMessages]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    setSendError('');
    if (!inputText.trim() || !selectedFriend || !currentUserId || sending) return;

    const messageText = inputText.trim();
    setSending(true);
    try {
      const createdMsg = await window.api.sendMessage(selectedFriendId, messageText);
      setInputText('');
      setMessages(prev => [...prev, createdMsg]);
    } catch (err) {
      setSendError(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const friendObjects = (friends || []).map(f => f.user || f);
  const filteredFriends = friendObjects.filter(f => 
    (f.display_name || f.username).toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedFriendStatus = selectedFriend ? (selectedFriend.status || 'Available') : 'Available';

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9998 }}>
      <div 
        className="modal-body" 
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '820px',
          width: '92%',
          height: '560px',
          padding: 0,
          display: 'flex',
          overflow: 'hidden'
        }}
      >
        {/* Friends Sidebar inside Chat */}
        <div style={{ width: '260px', borderRight: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', background: '#F8FAFC' }}>
          <div style={{ padding: '14px', borderBottom: '1px solid var(--border-color)' }}>
            <h4 style={{ fontFamily: 'Outfit', fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--text-main)', marginBottom: '8px' }}>
              Conversations
            </h4>
            <input 
              className="input-field" 
              placeholder="Filter friends..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ fontSize: '12px', padding: '6px 10px' }}
            />
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filteredFriends.length === 0 ? (
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '20px 10px' }}>
                No friends available to chat. Add friends on the Friends page!
              </p>
            ) : (
              filteredFriends.map(f => {
                const fId = f.id || f.user_id;
                const isSelected = selectedFriend && (selectedFriend.id === fId || selectedFriend.user_id === fId);
                const avatar = f.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${f.username}`;
                const fStatus = f.status || 'Available';

                return (
                  <div 
                    key={fId}
                    onClick={() => { setSelectedFriend(f); setSendError(''); }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 14px',
                      cursor: 'pointer',
                      background: isSelected ? '#EEF2FF' : 'transparent',
                      borderLeft: isSelected ? '3px solid var(--primary)' : '3px solid transparent',
                      borderBottom: '1px solid var(--border-subtle)'
                    }}
                  >
                    <div style={{ position: 'relative', width: '34px', height: '34px' }}>
                      <img src={avatar} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                      <span style={{
                        position: 'absolute',
                        bottom: '-1px',
                        right: '-1px',
                        width: '9px',
                        height: '9px',
                        borderRadius: '50%',
                        backgroundColor: getStatusColor(fStatus),
                        border: '2px solid #FFFFFF'
                      }}></span>
                    </div>
                    <div style={{ overflow: 'hidden', flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {f.display_name || f.username}
                      </div>
                      <div style={{ fontSize: '11px', color: getStatusColor(fStatus), fontWeight: 600 }}>
                        ● {fStatus}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Chat Main Window */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#FFFFFF' }}>
          {selectedFriend ? (
            <>
              {/* Chat Header */}
              <div style={{ padding: '12px 18px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ position: 'relative', width: '36px', height: '36px' }}>
                    <img 
                      src={selectedFriend.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${selectedFriend.username}`} 
                      style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} 
                    />
                    <span style={{
                      position: 'absolute',
                      bottom: '0',
                      right: '0',
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: getStatusColor(selectedFriendStatus),
                      border: '2px solid #FFFFFF'
                    }}></span>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-main)' }}>
                      {selectedFriend.display_name || selectedFriend.username}
                    </div>
                    <div style={{ fontSize: '11px', color: getStatusColor(selectedFriendStatus), fontWeight: 700 }}>
                      ● {selectedFriendStatus}
                    </div>
                  </div>
                </div>
                <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '16px' }}>
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>

              {/* Messages Body */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', background: '#F8FAFC' }}>
                {messages.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', margin: 'auto', fontSize: '13px' }}>
                    <i className="fa-solid fa-comments" style={{ fontSize: '32px', color: '#CBD5E1', marginBottom: '8px' }}></i>
                    <p>No messages yet. Send a motivational greeting to @{selectedFriend.username}!</p>
                  </div>
                ) : (
                  messages.map(m => {
                    const isMe = Number(m.sender_id) === Number(currentUserId);
                    return (
                      <div 
                        key={m.id} 
                        style={{
                          alignSelf: isMe ? 'flex-end' : 'flex-start',
                          maxWidth: '70%',
                          padding: '10px 14px',
                          borderRadius: '12px',
                          background: isMe ? 'var(--primary)' : '#FFFFFF',
                          color: isMe ? '#FFFFFF' : 'var(--text-main)',
                          boxShadow: 'var(--shadow-sm)',
                          border: isMe ? 'none' : '1px solid var(--border-color)',
                          fontSize: '13px',
                          lineHeight: '1.4'
                        }}
                      >
                        <div>{m.text}</div>
                        <div style={{ fontSize: '10px', color: isMe ? '#C7D2FE' : 'var(--text-dim)', textAlign: 'right', marginTop: '4px' }}>
                          {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Footer */}
              <form onSubmit={handleSend} style={{ padding: '12px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '8px', background: '#FFFFFF' }}>
                <input 
                  className="input-field" 
                  placeholder={`Message @${selectedFriend.username}...`}
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  disabled={sending}
                  style={{ flex: 1, fontSize: '13px', padding: '8px 12px' }}
                />
                <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px' }} disabled={sending}>
                  <i className={sending ? "fa-solid fa-circle-notch fa-spin" : "fa-solid fa-paper-plane"}></i>
                </button>
              </form>
              {sendError && <div style={{ fontSize: '11px', color: '#EF4444', padding: '0 12px 6px 12px' }}>{sendError}</div>}
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '13px' }}>
              Select a friend from the left sidebar to start chatting.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- 7. UnfriendModal Component ---
function UnfriendModal({ friend, onClose, onConfirm }) {
  if (!friend) return null;
  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div className="modal-body" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px', textAlign: 'center' }}>
        <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: '36px', color: '#EF4444', marginBottom: '12px' }}></i>
        <h4 style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 700, color: 'var(--text-main)', margin: '0 0 8px 0' }}>
          Remove Friend?
        </h4>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
          Are you sure you want to unfriend @{friend.username}? You can always send another friend request later.
        </p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
          <button className="btn" style={{ flex: 1, background: '#EF4444', color: '#FFF' }} onClick={() => onConfirm(friend)}>
            Unfriend
          </button>
        </div>
      </div>
    </div>
  );
}

// --- 8. PhotoUploadModal Component ---
function PhotoUploadModal({ user, onClose, onSavePhoto, onRemovePhoto }) {
  const [preview, setPreview] = useState(null);

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    if (preview && user && user.id) {
      window.storageService.saveProfilePhoto(user.id, preview);
      onSavePhoto();
      onClose();
    }
  };

  const handleRemove = () => {
    if (user && user.id) {
      window.storageService.removeProfilePhoto(user.id);
      onRemovePhoto();
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div className="modal-body" onClick={e => e.stopPropagation()} style={{ maxWidth: '440px', textAlign: 'center' }}>
        <h3 style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 700, marginBottom: '14px', color: 'var(--text-main)' }}>
          Update Profile Photo
        </h3>
        <div style={{ margin: '16px 0' }}>
          <img 
            src={preview || window.storageService.getProfilePhoto(user.id) || user.avatar_url} 
            style={{ width: '90px', height: '90px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary)' }}
          />
        </div>
        <input type="file" accept="image/*" onChange={handleFile} style={{ fontSize: '12px', marginBottom: '16px' }} />
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
          <button className="btn btn-secondary" onClick={handleRemove} style={{ color: '#EF4444' }}>Remove Photo</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!preview}>Save Photo</button>
        </div>
      </div>
    </div>
  );
}

// --- 9. DashboardPage Component ---
function DashboardPage({ user, setUser, showToast }) {
  const [habits, setHabits] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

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

  useEffect(() => { loadData(); }, [user]);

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
  const userStatus = user ? (user.status || 'Available') : 'Available';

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
            Level {user.level} warrior • {user.total_points} XP • Status: <strong style={{ color: getStatusColor(userStatus) }}>● {userStatus}</strong>
          </p>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ position: 'relative', width: '64px', height: '64px', margin: '0 auto' }}>
            <img 
              src={avatarSrc} 
              alt="User Avatar"
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '2px solid var(--primary)',
                boxShadow: 'var(--shadow-card)'
              }}
            />
            <span style={{
              position: 'absolute',
              bottom: '0',
              right: '0',
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              backgroundColor: getStatusColor(userStatus),
              border: '2px solid #FFFFFF'
            }}></span>
          </div>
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

// --- 10. HabitsPage Component ---
function HabitsPage({ user, setUser, showToast }) {
  const [habits, setHabits] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '', icon: '✨', category: 'health', target_count: 1, color: '#10B981'
  });

  const loadData = async () => {
    try {
      const [habitsData, catsData] = await Promise.all([
        window.api.getHabits(true),
        window.api.getCategories().catch(() => [])
      ]);
      setHabits(habitsData);
      setCategories(catsData);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { loadData(); }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    try {
      await window.api.createHabit(formData);
      showToast('New habit recorded to database!');
      setShowModal(false);
      setFormData({ title: '', icon: '✨', category: 'health', target_count: 1, color: '#10B981' });
      loadData();
    } catch (e) {
      showToast(e.message || 'Error creating habit', 'error');
    }
  };

  const handleCheckin = async (habitId) => {
    try {
      const res = await window.api.checkinHabit(habitId, 1);
      showToast(`+${res.points_earned} XP earned! Streak: ${res.habit_current_streak} days 🔥`);
      setUser(prev => ({ ...prev, total_points: res.total_points, level: res.user_level, current_streak: res.user_current_streak }));
      loadData();
    } catch (e) {
      showToast(e.message || 'Checkin error', 'error');
    }
  };

  const handleDelete = async (habitId) => {
    if (!window.confirm('Permanently delete this habit and its database logs?')) return;
    try {
      await window.api.deleteHabit(habitId, true);
      showToast('Habit deleted!');
      loadData();
    } catch (e) {
      showToast(e.message || 'Error deleting habit', 'error');
    }
  };

  const filteredHabits = selectedCategory === 'all' 
    ? habits 
    : habits.filter(h => h.category === selectedCategory);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontFamily: 'Outfit', fontSize: '22px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
            Habit Catalog & Management
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '2px' }}>
            Relational habits mapped with categories and foreign keys.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <i className="fa-solid fa-plus"></i> Create Habit
        </button>
      </div>

      {/* Category Filter Pills */}
      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '16px' }}>
        <button 
          className={`btn ${selectedCategory === 'all' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setSelectedCategory('all')}
          style={{ padding: '6px 14px', fontSize: '12px' }}
        >
          All ({habits.length})
        </button>
        {categories.map(c => (
          <button 
            key={c.slug}
            className={`btn ${selectedCategory === c.slug ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSelectedCategory(c.slug)}
            style={{ padding: '6px 14px', fontSize: '12px' }}
          >
            {c.icon} {c.name}
          </button>
        ))}
      </div>

      {filteredHabits.length === 0 ? (
        <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No habits found in this category.</p>
        </div>
      ) : (
        <div className="habits-grid">
          {filteredHabits.map(habit => {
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
                      <i className="fa-solid fa-fire"></i> {habit.current_streak || 0}
                    </div>
                  </div>

                  <div className="habit-progress-bar">
                    <div className="progress-info">
                      <span>Target: {habit.target_count} daily</span>
                      <span>Best Streak: {habit.longest_streak || habit.current_streak || 0}d</span>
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
                    <i className="fa-solid fa-circle-check"></i> {isCompleted ? 'Completed (+10 XP)' : 'Mark Complete'}
                  </button>
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => handleDelete(habit.id)}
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

      {/* Create Habit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-body" onClick={e => e.stopPropagation()}>
            <h3 style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 800, marginBottom: '16px', color: 'var(--text-main)' }}>
              Create New Habit
            </h3>

            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                  Habit Title
                </label>
                <input 
                  className="input-field" 
                  placeholder="e.g. Read 20 Pages of Database Systems" 
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                    Category
                  </label>
                  <select 
                    className="input-field"
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="health">Health & Fitness</option>
                    <option value="study">Study & Learning</option>
                    <option value="mindfulness">Mindfulness & Wellness</option>
                    <option value="productivity">Work & Productivity</option>
                    <option value="growth">Personal Growth</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                    Icon Emoji
                  </label>
                  <input 
                    className="input-field" 
                    value={formData.icon}
                    onChange={e => setFormData({ ...formData, icon: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                    Daily Target Count
                  </label>
                  <input 
                    type="number"
                    min="1"
                    className="input-field" 
                    value={formData.target_count}
                    onChange={e => setFormData({ ...formData, target_count: parseInt(e.target.value) || 1 })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                    Theme Color
                  </label>
                  <input 
                    type="color"
                    className="input-field" 
                    value={formData.color}
                    onChange={e => setFormData({ ...formData, color: e.target.value })}
                    style={{ height: '42px', padding: '4px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Save to Database
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// --- 11. CalendarPage Component (Database Heatmap) ---
function CalendarPage() {
  const [heatmap, setHeatmap] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.api.getCalendarHeatmap(null, 365)
      .then(data => {
        setHeatmap(data);
        if (data.length > 0) setSelectedCell(data[data.length - 1]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const totalCompletions = heatmap.reduce((acc, cur) => acc + (cur.completed_count || 0), 0);
  const totalPoints = heatmap.reduce((acc, cur) => acc + (cur.points || 0), 0);

  return (
    <div>
      <div className="glass-panel" style={{ padding: '24px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <div>
            <h3 style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
              Relational Contribution Heatmap
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '2px' }}>
              Real SQL aggregation: habit logs grouped by date over 365 days.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <div className="stat-pill"><strong>{totalCompletions}</strong> completed</div>
            <div className="stat-pill points"><strong>{totalPoints}</strong> XP earned</div>
          </div>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>Loading heatmap from database...</p>
        ) : (
          <div className="heatmap-container">
            <div className="heatmap-grid">
              {heatmap.map((cell, idx) => (
                <div
                  key={idx}
                  className={`heatmap-cell level-${cell.level}`}
                  title={`${cell.date}: ${cell.completed_count} habits completed (+${cell.points} XP)`}
                  onClick={() => setSelectedCell(cell)}
                />
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '14px', fontSize: '12px', color: 'var(--text-muted)' }}>
          <span>Less Active</span>
          <span className="heatmap-cell level-0" style={{ display: 'inline-block' }}></span>
          <span className="heatmap-cell level-1" style={{ display: 'inline-block' }}></span>
          <span className="heatmap-cell level-2" style={{ display: 'inline-block' }}></span>
          <span className="heatmap-cell level-3" style={{ display: 'inline-block' }}></span>
          <span className="heatmap-cell level-4" style={{ display: 'inline-block' }}></span>
          <span>More Active</span>
        </div>
      </div>

      {selectedCell && (
        <div className="glass-panel" style={{ padding: '20px' }}>
          <h4 style={{ fontFamily: 'Outfit', fontSize: '16px', fontWeight: 700, color: 'var(--text-main)', margin: '0 0 8px 0' }}>
            <i className="fa-solid fa-calendar-day" style={{ color: 'var(--primary)' }}></i> Record Details for {selectedCell.date}
          </h4>
          <div style={{ display: 'flex', gap: '20px', fontSize: '13px', color: 'var(--text-body)' }}>
            <div><strong>Completed Habits:</strong> {selectedCell.completed_count}</div>
            <div><strong>Total Progress Count:</strong> {selectedCell.count}</div>
            <div><strong>XP Points Earned:</strong> +{selectedCell.points} XP</div>
            <div><strong>Intensity Level:</strong> {selectedCell.level} / 4</div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- 12. FriendsPage Component (Real Database Friend Request Flow) ---
function FriendsPage({ user, showToast, onOpenChat, onViewProfile, onUnfriend }) {
  const [friendsList, setFriendsList] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const data = await window.api.getFriends();
      setFriendsList(data.friends || []);
      setPendingRequests(data.pending_incoming || []);
    } catch (e) {
      console.error("Error fetching friends from database:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);

    try {
      const res = await window.api.searchUsers(searchQuery);
      setSearchResults(res);
    } catch (e) {
      showToast(e.message || 'Search failed', 'error');
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (targetUser) => {
    try {
      const res = await window.api.sendFriendRequest(targetUser.username || targetUser.id);
      showToast(res.message || `Friend request sent to @${targetUser.username}!`);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to send friend request', 'error');
    }
  };

  const handleAcceptRequest = async (reqItem) => {
    try {
      await window.api.respondFriendRequest(reqItem.friendship_id, 'accept');
      showToast(`Accepted friend request from @${reqItem.requester.username}!`);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to accept friend request', 'error');
    }
  };

  const handleRejectRequest = async (reqItem) => {
    try {
      await window.api.respondFriendRequest(reqItem.friendship_id, 'reject');
      showToast(`Rejected friend request from @${reqItem.requester.username}.`);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to reject friend request', 'error');
    }
  };

  const handleRemoveFriend = async (friendUser) => {
    const targetId = friendUser.id || friendUser.user_id;
    try {
      await window.api.removeFriend(targetId);
      showToast(`Removed @${friendUser.username} from friends.`);
      loadData();
    } catch (err) {
      showToast(err.message || 'Failed to remove friend', 'error');
    }
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto' }}>
      {/* Search & Find Users Card */}
      <div className="glass-panel" style={{ padding: '22px', marginBottom: '20px' }}>
        <h3 style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 700, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-main)' }}>
          <i className="fa-solid fa-user-plus" style={{ color: 'var(--primary)' }}></i> Find & Add Friends
        </h3>

        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px' }}>
          <input 
            className="input-field" 
            placeholder="Search users by username or display name..." 
            value={searchQuery} 
            onChange={e => setSearchQuery(e.target.value)} 
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn btn-primary" disabled={searching}>
            <i className="fa-solid fa-magnifying-glass"></i> {searching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {searchResults.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <h4 style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '10px' }}>Search Results</h4>
            {searchResults.map(u => {
              const uId = u.id || u.user_id;
              const isAlreadyFriend = friendsList.some(f => (f.user && f.user.id === uId) || f.id === uId);
              const uAvatar = u.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.username}`;
              const uStatus = u.status || 'Available';

              return (
                <div key={uId} style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  padding: '10px 14px', 
                  background: 'var(--bg-card-subtle)', 
                  borderRadius: '10px', 
                  marginBottom: '8px',
                  border: '1px solid var(--border-color)'
                }}>
                  <div 
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
                    onClick={() => onViewProfile(u)}
                  >
                    <div style={{ position: 'relative', width: '38px', height: '38px' }}>
                      <img 
                        src={uAvatar} 
                        style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                      />
                      <span style={{
                        position: 'absolute',
                        bottom: '0',
                        right: '0',
                        width: '9px',
                        height: '9px',
                        borderRadius: '50%',
                        backgroundColor: getStatusColor(uStatus),
                        border: '2px solid #FFFFFF'
                      }}></span>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{u.display_name || u.username}</span>
                        <span className={`user-status-badge ${getStatusClass(uStatus)}`} style={{ padding: '1px 6px', fontSize: '10px' }}>
                          {uStatus}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>@{u.username} • Lvl {u.level || 1} • {u.total_points || 0} XP</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <button className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '12px' }} onClick={() => onViewProfile(u)}>
                      Profile
                    </button>
                    {isAlreadyFriend ? (
                      <span className="status-badge completed">
                        <i className="fa-solid fa-check"></i> Friends
                      </span>
                    ) : (
                      <button className="btn btn-primary" style={{ padding: '5px 12px', fontSize: '12px' }} onClick={() => handleSendRequest(u)}>
                        + Add Friend
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pending Incoming Friend Requests */}
      {pendingRequests.length > 0 && (
        <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px', borderColor: '#FCD34D', background: '#FFFBEB' }}>
          <h4 style={{ color: '#B45309', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 700 }}>
            <i className="fa-solid fa-clock"></i> Pending Incoming Requests ({pendingRequests.length})
          </h4>
          {pendingRequests.map(req => (
            <div key={req.friendship_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #FDE68A' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img src={req.requester.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${req.requester.username}`} style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }} />
                <div>
                  <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '14px' }}>{req.requester.display_name || req.requester.username}</span>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: '6px' }}>@{req.requester.username}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button className="btn btn-success" style={{ padding: '5px 12px', fontSize: '12px' }} onClick={() => handleAcceptRequest(req)}>
                  Accept
                </button>
                <button className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '12px', color: '#EF4444' }} onClick={() => handleRejectRequest(req)}>
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Friends Grid */}
      <div className="glass-panel" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
            My Friends ({friendsList.length})
          </h3>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Loading friends list from database...</p>
        ) : friendsList.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px 0', color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-user-group" style={{ fontSize: '38px', color: 'var(--primary)', marginBottom: '12px' }}></i>
            <h4 style={{ color: 'var(--text-main)', fontFamily: 'Outfit' }}>No friends connected yet</h4>
            <p style={{ fontSize: '13px', marginTop: '4px' }}>Search for user accounts above to connect in the database!</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
            {friendsList.map(friend => (
              <FriendCard 
                key={friend.friendship_id || (friend.user ? friend.user.id : friend.id)} 
                friend={friend} 
                onViewProfile={onViewProfile}
                onOpenChat={onOpenChat}
                onUnfriend={handleRemoveFriend}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// --- 13. LeaderboardPage Component ---
function LeaderboardPage({ user, onViewProfile }) {
  const [scope, setScope] = useState('global');
  const [period, setPeriod] = useState('all_time');
  const [data, setData] = useState({ rankings: [], user_rank: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const fn = scope === 'global' ? window.api.getGlobalLeaderboard(period) : window.api.getFriendsLeaderboard(period);
    fn.then(setData).catch(console.error).finally(() => setLoading(false));
  }, [scope, period, user]);

  const topThree = data.rankings.slice(0, 3);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontFamily: 'Outfit', fontSize: '22px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
            Rankings & Competitions
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '2px' }}>
            Real SQL ranking ordered by points and active streaks.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          <button className={`btn ${scope === 'global' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setScope('global')}>Global</button>
          <button className={`btn ${scope === 'friends' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setScope('friends')}>Friends Only</button>
        </div>
      </div>

      {/* Podium for Top 3 */}
      {topThree.length > 0 && (
        <div className="podium-container">
          {topThree[1] && (
            <div className="podium-card rank-2">
              <div style={{ fontSize: '20px', color: '#64748B', fontWeight: 800 }}>🥈 2nd</div>
              <img src={topThree[1].avatar_url} style={{ width: '44px', height: '44px', borderRadius: '50%', margin: '8px 0' }} />
              <div style={{ fontWeight: 700, fontSize: '13px' }}>{topThree[1].display_name || topThree[1].username}</div>
              <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>{topThree[1].points} XP</div>
            </div>
          )}

          {topThree[0] && (
            <div className="podium-card rank-1">
              <div style={{ fontSize: '24px', color: '#D97706', fontWeight: 800 }}>👑 1st</div>
              <img src={topThree[0].avatar_url} style={{ width: '52px', height: '52px', borderRadius: '50%', border: '2px solid #FCD34D', margin: '8px 0' }} />
              <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-main)' }}>{topThree[0].display_name || topThree[0].username}</div>
              <div style={{ fontSize: '13px', color: '#B45309', fontWeight: 700 }}>{topThree[0].points} XP</div>
            </div>
          )}

          {topThree[2] && (
            <div className="podium-card rank-3">
              <div style={{ fontSize: '20px', color: '#B45309', fontWeight: 800 }}>🥉 3rd</div>
              <img src={topThree[2].avatar_url} style={{ width: '44px', height: '44px', borderRadius: '50%', margin: '8px 0' }} />
              <div style={{ fontWeight: 700, fontSize: '13px' }}>{topThree[2].display_name || topThree[2].username}</div>
              <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>{topThree[2].points} XP</div>
            </div>
          )}
        </div>
      )}

      {/* Leaderboard Table */}
      <div className="glass-panel" style={{ padding: '16px' }}>
        <table className="leaderboard-table">
          <thead>
            <tr style={{ color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>
              <th style={{ padding: '8px 16px', textAlign: 'left' }}>Rank</th>
              <th style={{ padding: '8px 16px', textAlign: 'left' }}>User</th>
              <th style={{ padding: '8px 16px', textAlign: 'left' }}>Level</th>
              <th style={{ padding: '8px 16px', textAlign: 'left' }}>Streak</th>
              <th style={{ padding: '8px 16px', textAlign: 'right' }}>Total XP</th>
            </tr>
          </thead>
          <tbody>
            {data.rankings.map(row => (
              <tr key={row.user_id} className={`leaderboard-row ${row.is_me ? 'my-row' : ''}`}>
                <td style={{ fontWeight: 800, color: row.rank <= 3 ? 'var(--primary)' : 'var(--text-body)' }}>
                  #{row.rank}
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img src={row.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${row.username}`} style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-main)' }}>
                        {row.display_name || row.username} {row.is_me && <span style={{ fontSize: '10px', background: '#EEF2FF', color: '#4F46E5', padding: '1px 6px', borderRadius: '4px' }}>You</span>}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>@{row.username}</div>
                    </div>
                  </div>
                </td>
                <td><span style={{ background: '#F1F5F9', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: 600 }}>Lvl {row.level}</span></td>
                <td><span style={{ color: '#E11D48', fontWeight: 700, fontSize: '12px' }}>🔥 {row.current_streak}d</span></td>
                <td style={{ textAlign: 'right', fontWeight: 800, color: 'var(--text-main)' }}>{row.points} XP</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- 14. RewardsPage Component ---
function RewardsPage({ user, setUser, showToast }) {
  const [rewards, setRewards] = useState([]);
  const [badges, setBadges] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [rData, bData] = await Promise.all([
        window.api.getRewards(),
        window.api.getBadges()
      ]);
      setRewards(rData || []);
      setBadges(bData || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [user]);

  const handleRedeem = async (reward) => {
    try {
      const res = await window.api.redeemReward(reward.id);
      showToast(res.message || `Redeemed ${reward.name}!`);
      setUser(prev => ({ ...prev, total_points: res.remaining_points }));
      loadData();
    } catch (e) {
      showToast(e.message || 'Cannot redeem', 'error');
    }
  };

  const unlockedBadges = badges.filter(b => b.is_unlocked);
  const lockedBadges = badges.filter(b => !b.is_unlocked);

  const filteredBadges = filter === 'unlocked'
    ? unlockedBadges
    : filter === 'locked'
    ? lockedBadges
    : badges;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontFamily: 'Outfit', fontSize: '22px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
            Rewards & Achievement Badges
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '2px' }}>
            Earn XP via habit check-ins and streaks to unlock trophies and store rewards.
          </p>
        </div>
        <div className="stat-pill points" style={{ fontSize: '14px', padding: '6px 14px' }}>
          Available: <strong>{user ? (user.total_points || 0) : 0} XP</strong>
        </div>
      </div>

      {/* Badges Section */}
      <div style={{ marginBottom: '36px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div>
            <h3 style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Unlocked & Available Badges
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {unlockedBadges.length} of {badges.length} badges unlocked
            </span>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            <button 
              className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('all')}
              style={{ padding: '5px 12px', fontSize: '12px' }}
            >
              All ({badges.length})
            </button>
            <button 
              className={`btn ${filter === 'unlocked' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('unlocked')}
              style={{ padding: '5px 12px', fontSize: '12px' }}
            >
              ✓ Unlocked ({unlockedBadges.length})
            </button>
            <button 
              className={`btn ${filter === 'locked' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilter('locked')}
              style={{ padding: '5px 12px', fontSize: '12px' }}
            >
              🔒 In Progress ({lockedBadges.length})
            </button>
          </div>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Evaluating badge criteria and progress from database...</p>
        ) : filteredBadges.length === 0 ? (
          <div className="glass-panel" style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No badges found in this filter view.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
            {filteredBadges.map(b => {
              const isUnlocked = Boolean(b.is_unlocked);
              const progressPct = b.progress_percentage || (isUnlocked ? 100 : 0);

              return (
                <div 
                  key={b.id} 
                  className={`badge-card ${isUnlocked ? 'unlocked' : 'locked'}`}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                      <div style={{
                        fontSize: '30px',
                        width: '46px',
                        height: '46px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: isUnlocked ? '#ECFDF5' : '#F1F5F9',
                        borderRadius: '12px',
                        border: isUnlocked ? '1px solid #A7F3D0' : '1px solid #E2E8F0'
                      }}>
                        {b.icon_url || '🏆'}
                      </div>
                      
                      <span className={`badge-pill ${isUnlocked ? 'unlocked' : 'locked'}`}>
                        {isUnlocked ? (
                          <>
                            <i className="fa-solid fa-circle-check"></i> Unlocked
                          </>
                        ) : (
                          <>
                            <i className="fa-solid fa-lock"></i> Locked
                          </>
                        )}
                      </span>
                    </div>

                    <h4 style={{ fontFamily: 'Outfit', fontSize: '15px', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--text-main)' }}>
                      {b.name}
                    </h4>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 12px 0', lineHeight: '1.4' }}>
                      {b.description}
                    </p>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', fontWeight: 600 }}>
                      <span style={{ color: isUnlocked ? '#059669' : 'var(--text-muted)' }}>
                        {isUnlocked ? (
                          '✓ Achieved!'
                        ) : (
                          `Progress: ${b.current_value || 0} / ${b.target_value} ${b.unit || ''}`
                        )}
                      </span>
                      <span style={{ color: isUnlocked ? '#059669' : '#4F46E5', fontWeight: 700 }}>
                        {progressPct}%
                      </span>
                    </div>

                    <div className="badge-progress-track">
                      <div 
                        className={`badge-progress-fill ${isUnlocked ? 'unlocked' : 'locked'}`}
                        style={{ width: `${progressPct}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rewards Store */}
      <h3 style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 700, marginBottom: '14px', color: 'var(--text-main)' }}>
        Redeemable Rewards Store
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '14px' }}>
        {rewards.map(r => (
          <div key={r.id} className="glass-panel" style={{ padding: '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>{r.image_url}</div>
              <h4 style={{ fontFamily: 'Outfit', fontSize: '15px', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>{r.name}</h4>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '6px 0 12px 0' }}>{r.description}</p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
              <span style={{ fontWeight: 800, color: '#D97706', fontSize: '14px' }}>{r.cost_points} XP</span>
              <button 
                className="btn btn-primary" 
                style={{ padding: '6px 14px', fontSize: '12px' }}
                disabled={r.is_owned || (user ? user.total_points < r.cost_points : true)}
                onClick={() => handleRedeem(r)}
              >
                {r.is_owned ? 'Owned' : 'Redeem'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- 15. AnalyticsPage Component ---
function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    window.api.getAnalyticsSummary()
      .then(setAnalytics)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!analytics || !chartRef.current || !window.Chart) return;
    const ctx = chartRef.current.getContext('2d');

    if (chartInstance.current) {
      chartInstance.current.destroy();
    }

    const labels = analytics.weekly_trend.map(t => `${t.day} (${t.date.slice(5)})`);
    const dataRates = analytics.weekly_trend.map(t => t.rate);
    const dataCompletions = analytics.weekly_trend.map(t => t.completed);

    chartInstance.current = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Completion Rate %',
            data: dataRates,
            borderColor: '#4F46E5',
            backgroundColor: 'rgba(79, 70, 229, 0.08)',
            fill: true,
            tension: 0.35,
            yAxisID: 'y'
          },
          {
            label: 'Completed Habits Count',
            data: dataCompletions,
            borderColor: '#10B981',
            backgroundColor: 'rgba(16, 185, 129, 0.08)',
            fill: false,
            tension: 0.35,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: '#0F172A', font: { family: 'Inter', weight: 600 } } }
        },
        scales: {
          x: { ticks: { color: '#64748B' }, grid: { color: '#E2E8F0' } },
          y: { min: 0, max: 100, ticks: { color: '#64748B', callback: v => `${v}%` }, grid: { color: '#E2E8F0' } },
          y1: { position: 'right', min: 0, ticks: { color: '#64748B', stepSize: 1 }, grid: { display: false } }
        }
      }
    });

    return () => {
      if (chartInstance.current) chartInstance.current.destroy();
    };
  }, [analytics]);

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'Outfit', fontSize: '22px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
          Relational Database Analytics
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '2px' }}>
          Real-time metrics computed via SQL aggregate queries (COUNT, GROUP BY, JOIN).
        </p>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Computing database analytics...</p>
      ) : analytics && (
        <>
          <div className="db-stats-grid">
            <div className="db-stat-card">
              <div className="label">Total Habits</div>
              <div className="value">{analytics.total_habits}</div>
              <div className="subtext">{analytics.active_habits} active</div>
            </div>
            <div className="db-stat-card">
              <div className="label">Completed Today</div>
              <div className="value" style={{ color: '#059669' }}>{analytics.completed_today}</div>
              <div className="subtext">{analytics.completion_rate}% today's rate</div>
            </div>
            <div className="db-stat-card">
              <div className="label">Total DB Logs</div>
              <div className="value">{analytics.total_habit_logs}</div>
              <div className="subtext">Recorded in habit_logs</div>
            </div>
            <div className="db-stat-card">
              <div className="label">Current Streak</div>
              <div className="value" style={{ color: '#D97706' }}>{analytics.current_streak}d</div>
              <div className="subtext">Longest: {analytics.longest_streak}d</div>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '24px', marginBottom: '20px' }}>
            <h3 style={{ fontFamily: 'Outfit', fontSize: '17px', fontWeight: 700, marginBottom: '16px', color: 'var(--text-main)' }}>
              Past 7 Days Habit Completion Trend (SQL GROUP BY Date)
            </h3>
            <canvas ref={chartRef} height="90"></canvas>
          </div>

          {analytics.db_table_counts && (
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h4 style={{ fontFamily: 'Outfit', fontSize: '15px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-main)' }}>
                Relational Database Table Scale Overview
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
                {Object.entries(analytics.db_table_counts).map(([tbl, cnt]) => (
                  <div key={tbl} style={{ padding: '10px', background: 'var(--bg-card-subtle)', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>{tbl}</div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary)', marginTop: '2px' }}>{cnt} rows</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// --- 16. DatabasePage Component ---
function DatabasePage({ user }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.api.getDbRecords(100)
      .then(data => setRecords(data.records || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'Outfit', fontSize: '22px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
          DBMS Relational Records Explorer
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '2px' }}>
          Live view of relational tuples from <code style={{ fontFamily: 'var(--font-mono)', background: '#EEF2FF', color: '#4F46E5', padding: '2px 6px', borderRadius: '4px' }}>habit_logs JOIN habits</code> in MySQL / SQLite.
        </p>
      </div>

      <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ fontFamily: 'Outfit', fontSize: '16px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
            Query: <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--primary)', fontWeight: 600 }}>SELECT * FROM habit_logs JOIN habits ON ... WHERE user_id = {user ? user.id : '?'}</span>
          </h3>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Showing {records.length} database rows</span>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Executing relational query...</p>
        ) : records.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
            No check-in logs recorded in database yet. Mark a habit complete on the dashboard!
          </div>
        ) : (
          <div className="dbms-table-container">
            <table className="dbms-table">
              <thead>
                <tr>
                  <th>Log ID (PK)</th>
                  <th>Habit Name</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Progress / Target</th>
                  <th>Status</th>
                  <th>XP Earned</th>
                  <th>Habit ID (FK)</th>
                  <th>User ID (FK)</th>
                </tr>
              </thead>
              <tbody>
                {records.map(r => (
                  <tr key={r.log_id}>
                    <td><span className="pk-badge">#{r.log_id}</span></td>
                    <td style={{ fontWeight: 600 }}>{r.habit_icon} {r.habit_title}</td>
                    <td><span style={{ textTransform: 'capitalize' }}>{r.category}</span></td>
                    <td>{r.log_date}</td>
                    <td>{r.progress_count} / {r.target_count}</td>
                    <td>
                      {r.is_completed ? (
                        <span className="status-badge completed">Completed</span>
                      ) : (
                        <span className="status-badge pending">In Progress</span>
                      )}
                    </td>
                    <td style={{ fontWeight: 700, color: '#059669' }}>+{r.points_earned} XP</td>
                    <td><span className="fk-badge">habit_id: {r.habit_id}</span></td>
                    <td><span className="fk-badge">user_id: {r.user_id}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Schema Architecture Cards */}
      <div className="glass-panel" style={{ padding: '20px' }}>
        <h4 style={{ fontFamily: 'Outfit', fontSize: '15px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '12px' }}>
          Relational Database Entities & Foreign Key Constraints
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
          <div style={{ padding: '12px', background: 'var(--bg-card-subtle)', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '12px' }}>
            <strong style={{ color: 'var(--primary)' }}>users</strong> (PK: id)
            <div style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Stores authentication, status, points, levels, and user configuration.</div>
          </div>
          <div style={{ padding: '12px', background: 'var(--bg-card-subtle)', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '12px' }}>
            <strong style={{ color: 'var(--primary)' }}>messages</strong> (PK: id, FK: sender_id, recipient_id)
            <div style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Stores user-to-user conversation history with read status.</div>
          </div>
          <div style={{ padding: '12px', background: 'var(--bg-card-subtle)', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '12px' }}>
            <strong style={{ color: 'var(--primary)' }}>categories</strong> (PK: id)
            <div style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Normalized taxonomy for habits (Health, Study, Mindfulness, Productivity).</div>
          </div>
          <div style={{ padding: '12px', background: 'var(--bg-card-subtle)', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '12px' }}>
            <strong style={{ color: 'var(--primary)' }}>habits</strong> (PK: id, FK: user_id, category_id)
            <div style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Stores habit definitions, streaks, targets, and frequencies.</div>
          </div>
          <div style={{ padding: '12px', background: 'var(--bg-card-subtle)', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '12px' }}>
            <strong style={{ color: 'var(--primary)' }}>habit_logs</strong> (PK: id, FK: habit_id, user_id)
            <div style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Transactional daily check-in tuples powering heatmap and analytics.</div>
          </div>
          <div style={{ padding: '12px', background: 'var(--bg-card-subtle)', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '12px' }}>
            <strong style={{ color: 'var(--primary)' }}>friendships</strong> (PK: id, FK: requester_id, addressee_id)
            <div style={{ color: 'var(--text-muted)', marginTop: '4px' }}>Bilateral friendship tuples with status (pending, accepted).</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- 17. ProfilePage Component ---
function ProfilePage({ user, setUser, showToast, onOpenPhotoModal }) {
  const userId = user ? user.id : null;
  const [photo, setPhoto] = useState(userId ? window.storageService.getProfilePhoto(userId) : null);
  const [bio, setBio] = useState(user ? (user.bio || '') : '');
  const [displayName, setDisplayName] = useState(user ? (user.display_name || '') : '');
  const [privacy, setPrivacy] = useState(user ? (user.privacy || 'public') : 'public');
  const [status, setStatus] = useState(user ? (user.status || 'Available') : 'Available');

  useEffect(() => {
    if (!userId) return;
    setPhoto(window.storageService.getProfilePhoto(userId));

    const handlePhotoUpdate = (e) => setPhoto(e.detail);
    window.addEventListener(`habitflow_profile_photo_updated_${userId}`, handlePhotoUpdate);
    return () => window.removeEventListener(`habitflow_profile_photo_updated_${userId}`, handlePhotoUpdate);
  }, [userId]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const updated = await window.api.updateMe({ display_name: displayName, bio, privacy, status });
      setUser(prev => ({ ...prev, ...updated }));
      showToast('Profile and status updated in database!');
    } catch (err) {
      showToast(err.message || 'Error updating profile', 'error');
    }
  };

  const avatarSrc = photo || (user ? user.avatar_url : '') || `https://api.dicebear.com/7.x/bottts/svg?seed=${user ? user.username : 'user'}`;

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <div className="glass-panel" style={{ padding: '28px', textAlign: 'center', marginBottom: '20px' }}>
        <div style={{ position: 'relative', width: '90px', height: '90px', margin: '0 auto 12px auto' }}>
          <img 
            src={avatarSrc} 
            alt="Profile Avatar" 
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '3px solid var(--primary)',
              boxShadow: 'var(--shadow-card)'
            }}
          />
          <span style={{
            position: 'absolute',
            bottom: '4px',
            right: '4px',
            width: '16px',
            height: '16px',
            borderRadius: '50%',
            backgroundColor: getStatusColor(status),
            border: '2px solid #FFFFFF'
          }}></span>
          <button 
            onClick={onOpenPhotoModal}
            title="Change Photo"
            style={{
              position: 'absolute',
              top: '0',
              right: '-6px',
              background: 'var(--primary)',
              color: '#FFF',
              border: '2px solid #FFFFFF',
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: '12px'
            }}
          >
            <i className="fa-solid fa-camera"></i>
          </button>
        </div>

        <h3 style={{ fontFamily: 'Outfit', fontSize: '20px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
          {displayName || user.username}
        </h3>
        <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>@{user.username} • {user.email}</div>
        
        <div style={{ marginTop: '8px' }}>
          <span className={`user-status-badge ${getStatusClass(status)}`}>
            <span className={`status-dot ${getStatusClass(status)}`}></span>
            {status}
          </span>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '24px' }}>
        <h4 style={{ fontFamily: 'Outfit', fontSize: '16px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '16px' }}>
          Edit Profile & Availability Status
        </h4>

        <form onSubmit={handleSave}>
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Availability Status Badge
            </label>
            <select 
              className="input-field"
              value={status}
              onChange={e => setStatus(e.target.value)}
            >
              <option value="Available">🟢 Available (Online & active)</option>
              <option value="In Focus">🟣 In Focus (Studying / Deep Work)</option>
              <option value="Busy">🔴 Busy (Do Not Disturb)</option>
              <option value="Away">🟡 Away (Stepped Away)</option>
              <option value="Offline">⚪ Offline (Appear Offline)</option>
            </select>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Display Name
            </label>
            <input 
              className="input-field" 
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Bio / Daily Affirmation
            </label>
            <textarea 
              className="input-field" 
              rows="3"
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="What are your main habit goals?"
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Profile Privacy Setting
            </label>
            <select 
              className="input-field"
              value={privacy}
              onChange={e => setPrivacy(e.target.value)}
            >
              <option value="public">Public (Visible on Global Leaderboard)</option>
              <option value="friends">Friends Only</option>
              <option value="private">Private</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Save Changes
          </button>
        </form>
      </div>
    </div>
  );
}

// --- 18. LoginPage Component ---
function LoginPage({ onLoginSuccess, setRoute, showToast }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await window.api.login(email, password);
      showToast('Logged in successfully!');
      onLoginSuccess();
      window.location.hash = '#dashboard';
    } catch (err) {
      showToast(err.message || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC', padding: '20px' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '400px', padding: '32px', background: '#FFFFFF' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ width: '48px', height: '48px', background: 'var(--primary)', color: '#FFF', borderRadius: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', marginBottom: '10px' }}>
            <i className="fa-solid fa-fire-flame-curved"></i>
          </div>
          <h2 style={{ fontFamily: 'Outfit', fontSize: '24px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
            HabitFlow
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>
            Database-Driven Habit Management System
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Email Address</label>
            <input 
              type="email" 
              className="input-field" 
              placeholder="name@university.edu" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              required 
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Password</label>
            <input 
              type="password" 
              className="input-field" 
              placeholder="••••••••" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              required 
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={loading}>
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '13px', color: 'var(--text-muted)' }}>
          Don't have an account?{' '}
          <a href="#register" onClick={() => setRoute('#register')} style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>
            Register
          </a>
        </div>
      </div>
    </div>
  );
}

// --- 19. RegisterPage Component ---
function RegisterPage({ onRegisterSuccess, setRoute, showToast }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await window.api.register(username, email, password, displayName);
      showToast('Registration successful! Welcome to HabitFlow.');
      onRegisterSuccess();
      window.location.hash = '#dashboard';
    } catch (err) {
      showToast(err.message || 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC', padding: '20px' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '420px', padding: '32px', background: '#FFFFFF' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ width: '48px', height: '48px', background: 'var(--primary)', color: '#FFF', borderRadius: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', marginBottom: '10px' }}>
            <i className="fa-solid fa-fire-flame-curved"></i>
          </div>
          <h2 style={{ fontFamily: 'Outfit', fontSize: '24px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
            Create Account
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>
            Join HabitFlow Database System
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Username</label>
            <input 
              className="input-field" 
              placeholder="e.g. alex_runner" 
              value={username}
              onChange={e => setUsername(e.target.value)}
              required 
            />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Full Name / Display Name</label>
            <input 
              className="input-field" 
              placeholder="e.g. Alex Rivera" 
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Email Address</label>
            <input 
              type="email" 
              className="input-field" 
              placeholder="alex@example.com" 
              value={email}
              onChange={e => setEmail(e.target.value)}
              required 
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Password</label>
            <input 
              type="password" 
              className="input-field" 
              placeholder="At least 6 characters" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              required 
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={loading}>
            {loading ? 'Creating Account...' : 'Register Account'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '18px', fontSize: '13px', color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <a href="#login" onClick={() => setRoute('#login')} style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}>
            Log In
          </a>
        </div>
      </div>
    </div>
  );
}

// --- 20. Main App Entry Component ---
function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState(window.location.hash || '#dashboard');
  const [toast, setToast] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [friendsList, setFriendsList] = useState([]);

  // Modal states
  const [activeModal, setActiveModal] = useState(null);
  const [modalTargetUser, setModalTargetUser] = useState(null);

  useEffect(() => {
    const handleHashChange = () => {
      const currentHash = window.location.hash || '#dashboard';
      setRoute(currentHash);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const fetchProfile = async () => {
    if (!localStorage.getItem('access_token')) {
      setLoading(false);
      if (route !== '#register') setRoute('#login');
      return;
    }
    try {
      const profile = await window.api.getMe();
      setUser(profile);
      fetchNotifications();
      fetchFriends();
    } catch (err) {
      console.error(err);
      window.api.logout();
      setRoute('#login');
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const list = await window.api.getNotifications();
      setNotifications(list);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchFriends = async () => {
    try {
      const data = await window.api.getFriends();
      setFriendsList(data.friends || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleOpenChat = (targetUser = null) => {
    setModalTargetUser(targetUser);
    setActiveModal('chat');
  };

  const handleViewFriendProfile = (targetUser) => {
    setModalTargetUser(targetUser);
    setActiveModal('profile');
  };

  const handleTriggerUnfriend = (targetUser) => {
    setModalTargetUser(targetUser);
    setActiveModal('unfriend');
  };

  const handleConfirmUnfriend = async (targetUser) => {
    const targetId = targetUser.id || targetUser.user_id;
    try {
      await window.api.removeFriend(targetId);
      showToast(`Unfriended @${targetUser.username}.`, 'success');
      fetchFriends();
    } catch (e) {
      showToast(e.message || 'Error removing friend', 'error');
    }
    setActiveModal(null);
    setModalTargetUser(null);
  };

  const handleSendFriendRequest = async (targetUser) => {
    const targetId = targetUser.id || targetUser.user_id || targetUser.username;
    try {
      await window.api.sendFriendRequest(targetId);
      showToast(`Friend request sent to @${targetUser.username}!`);
      fetchFriends();
    } catch (err) {
      showToast(err.message || 'Error sending request', 'error');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC', color: 'var(--text-main)' }}>
        <div style={{ textAlign: 'center' }}>
          <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '36px', color: 'var(--primary)' }}></i>
          <p style={{ marginTop: '14px', color: 'var(--text-muted)', fontWeight: 600, fontSize: '14px' }}>Loading HabitFlow DBMS...</p>
        </div>
      </div>
    );
  }

  if (!user && (route === '#login' || route === '#register')) {
    if (route === '#register') {
      return <RegisterPage onRegisterSuccess={fetchProfile} setRoute={setRoute} showToast={showToast} />;
    }
    return <LoginPage onLoginSuccess={fetchProfile} setRoute={setRoute} showToast={showToast} />;
  }

  if (!user) {
    window.location.hash = '#login';
    return null;
  }

  return (
    <div className="app-container">
      <Toast toast={toast} />

      <Sidebar 
        route={route} 
        setRoute={setRoute} 
        user={user} 
        onLogout={() => { window.api.logout(); setUser(null); }} 
      />

      <div className="main-content">
        <Navbar
          user={user}
          route={route}
          notifications={notifications}
          showNotifDropdown={showNotifDropdown}
          setShowNotifDropdown={setShowNotifDropdown}
          onMarkRead={async (id) => {
            await window.api.markNotificationRead(id);
            fetchNotifications();
          }}
          onOpenChat={() => handleOpenChat(null)}
        />

        <div className="view-container">
          {route === '#dashboard' && (
            <DashboardPage 
              user={user} 
              setUser={setUser} 
              showToast={showToast} 
            />
          )}

          {route === '#habits' && (
            <HabitsPage user={user} setUser={setUser} showToast={showToast} />
          )}

          {route === '#calendar' && <CalendarPage />}

          {route === '#friends' && (
            <FriendsPage 
              user={user} 
              showToast={showToast}
              onOpenChat={handleOpenChat}
              onViewProfile={handleViewFriendProfile}
              onUnfriend={handleTriggerUnfriend}
              onSendFriendRequest={handleSendFriendRequest}
            />
          )}

          {route === '#leaderboard' && (
            <LeaderboardPage user={user} onViewProfile={handleViewFriendProfile} />
          )}

          {route === '#rewards' && (
            <RewardsPage user={user} setUser={setUser} showToast={showToast} />
          )}

          {route === '#analytics' && <AnalyticsPage />}

          {route === '#database' && <DatabasePage user={user} />}

          {route === '#profile' && (
            <ProfilePage 
              user={user} 
              setUser={setUser} 
              showToast={showToast}
              onOpenPhotoModal={() => setActiveModal('photo')}
            />
          )}
        </div>
      </div>

      {activeModal === 'chat' && (
        <ChatModal 
          activeFriend={modalTargetUser}
          friends={friendsList}
          user={user}
          onClose={() => setActiveModal(null)}
          onViewFriendProfile={handleViewFriendProfile}
          onUnfriend={handleTriggerUnfriend}
        />
      )}

      {activeModal === 'profile' && (
        <FriendProfileModal
          targetUser={modalTargetUser}
          currentUser={user}
          onClose={() => setActiveModal(null)}
          onOpenChat={handleOpenChat}
          onUnfriend={handleTriggerUnfriend}
          onSendFriendRequest={handleSendFriendRequest}
        />
      )}

      {activeModal === 'unfriend' && (
        <UnfriendModal
          friend={modalTargetUser}
          onClose={() => setActiveModal(null)}
          onConfirm={handleConfirmUnfriend}
        />
      )}

      {activeModal === 'photo' && (
        <PhotoUploadModal
          user={user}
          onClose={() => setActiveModal(null)}
          onSavePhoto={() => showToast('Profile photo updated!')}
          onRemovePhoto={() => showToast('Profile photo removed!')}
        />
      )}
    </div>
  );
}

// Render React Root
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
