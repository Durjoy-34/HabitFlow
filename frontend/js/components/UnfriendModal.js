// Unfriend Confirmation Modal Component
function UnfriendModal({ friend, onClose, onConfirm }) {
  if (!friend) return null;

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10000 }}>
      <div 
        className="glass-panel modal-body" 
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '420px',
          width: '90%',
          padding: '28px',
          borderRadius: '18px',
          textAlign: 'center',
          border: '1px solid rgba(239, 68, 68, 0.3)'
        }}
      >
        <div style={{
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          background: 'rgba(239, 68, 68, 0.15)',
          color: '#EF4444',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '28px',
          margin: '0 auto 16px auto'
        }}>
          <i className="fa-solid fa-user-minus"></i>
        </div>

        <h3 style={{ fontFamily: 'Outfit', fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>
          Unfriend @{friend.username}?
        </h3>

        <p style={{ color: '#94A3B8', fontSize: '14px', lineHeight: '1.5', marginBottom: '24px' }}>
          Are you sure you want to remove <strong>{friend.display_name || friend.username}</strong> from your friends list? You will no longer be able to message each other or see private habit updates.
        </p>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            className="btn btn-secondary" 
            onClick={onClose}
            style={{ flex: 1, padding: '10px' }}
          >
            Cancel
          </button>
          <button 
            className="btn" 
            onClick={() => onConfirm(friend)}
            style={{ 
              flex: 1, 
              padding: '10px', 
              background: '#EF4444', 
              color: '#FFF', 
              fontWeight: 700,
              boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)'
            }}
          >
            Confirm Unfriend
          </button>
        </div>
      </div>
    </div>
  );
}

window.UnfriendModal = UnfriendModal;
