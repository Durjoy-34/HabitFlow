// Profile Photo Upload Modal Component (Strict User-Scoped)
function PhotoUploadModal({ user, onClose, onSavePhoto, onRemovePhoto }) {
  const userId = user ? user.id : null;
  const currentPhoto = userId ? window.storageService.getProfilePhoto(userId) : null;

  const [selectedFile, setSelectedFile] = React.useState(null);
  const [previewUrl, setPreviewUrl] = React.useState(currentPhoto || null);
  const [error, setError] = React.useState('');
  const fileInputRef = React.useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP, etc.)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size should be less than 5MB');
      return;
    }

    setError('');
    setSelectedFile(file);

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!previewUrl) {
      setError('Please select an image first!');
      return;
    }
    if (userId) {
      window.storageService.saveProfilePhoto(userId, previewUrl);
    }
    onSavePhoto(previewUrl);
    onClose();
  };

  const handleRemove = () => {
    if (userId) {
      window.storageService.removeProfilePhoto(userId);
    }
    onRemovePhoto();
    setPreviewUrl(null);
    setSelectedFile(null);
    onClose();
  };

  const defaultAvatar = `https://api.dicebear.com/7.x/bottts/svg?seed=${user ? user.username : 'user'}`;

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10000 }}>
      <div 
        className="glass-panel modal-body" 
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: '460px',
          width: '90%',
          padding: '28px',
          borderRadius: '20px',
          textAlign: 'center',
          border: '1px solid rgba(99, 102, 241, 0.3)'
        }}
      >
        <h3 style={{ fontFamily: 'Outfit', fontSize: '22px', fontWeight: 800, marginBottom: '6px' }}>
          Upload Profile Photo 📸
        </h3>
        <p style={{ color: '#94A3B8', fontSize: '13px', marginBottom: '24px' }}>
          Personalize your avatar for @{user ? user.username : 'user'} across HabitFlow.
        </p>

        {/* Photo Preview Container */}
        <div style={{ position: 'relative', width: '130px', height: '130px', margin: '0 auto 20px auto' }}>
          <img 
            src={previewUrl || defaultAvatar} 
            alt="Profile Preview" 
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '4px solid var(--accent-primary)',
              boxShadow: '0 8px 30px rgba(99, 102, 241, 0.4)'
            }}
          />
        </div>

        {error && (
          <p style={{ color: '#EF4444', fontSize: '13px', marginBottom: '16px', fontWeight: 600 }}>{error}</p>
        )}

        {/* File Input */}
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept="image/*" 
          style={{ display: 'none' }} 
        />

        {/* Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            style={{ padding: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            <i className="fa-solid fa-cloud-arrow-up"></i>
            {previewUrl && previewUrl !== currentPhoto ? 'Choose Different Photo' : currentPhoto ? 'Change Photo' : 'Select Photo from Device'}
          </button>

          {currentPhoto && (
            <button 
              className="btn" 
              onClick={handleRemove}
              style={{ 
                padding: '8px', 
                background: 'rgba(239, 68, 68, 0.15)', 
                color: '#EF4444', 
                border: '1px solid rgba(239, 68, 68, 0.3)',
                fontSize: '13px'
              }}
            >
              <i className="fa-solid fa-trash"></i> Remove Photo (Restore Default Avatar)
            </button>
          )}
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', gap: '12px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
          <button className="btn btn-secondary" onClick={onClose} style={{ flex: 1 }}>Cancel</button>
          <button 
            className="btn btn-primary" 
            onClick={handleSave} 
            disabled={!selectedFile && previewUrl === currentPhoto}
            style={{ flex: 1 }}
          >
            Save Photo
          </button>
        </div>
      </div>
    </div>
  );
}

window.PhotoUploadModal = PhotoUploadModal;
