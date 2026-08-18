// Profile Page Component
function ProfilePage({ user, setUser, showToast, onOpenPhotoModal }) {
  const userId = user ? user.id : null;
  const [photo, setPhoto] = React.useState(userId ? window.storageService.getProfilePhoto(userId) : null);
  const [bio, setBio] = React.useState(user ? (user.bio || '') : '');
  const [displayName, setDisplayName] = React.useState(user ? (user.display_name || '') : '');
  const [privacy, setPrivacy] = React.useState(user ? (user.privacy || 'public') : 'public');
  const [status, setStatus] = React.useState(user ? (user.status || 'Available') : 'Available');

  React.useEffect(() => {
    if (!userId) return;
    setPhoto(window.storageService.getProfilePhoto(userId));

    const handlePhotoUpdate = (e) => setPhoto(e.detail);
    window.addEventListener(`habitflow_profile_photo_updated_${userId}`, handlePhotoUpdate);
    return () => window.removeEventListener(`habitflow_profile_photo_updated_${userId}`, handlePhotoUpdate);
  }, [userId]);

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

window.ProfilePage = ProfilePage;
