// Toast Alert Component
function Toast({ toast }) {
  if (!toast) return null;

  const isError = toast.type === 'error';
  return (
    <div style={{
      position: 'fixed',
      top: '24px',
      right: '24px',
      zIndex: 99999,
      background: isError ? 'rgba(239, 68, 68, 0.95)' : 'rgba(16, 185, 129, 0.95)',
      backdropFilter: 'blur(16px)',
      color: '#FFF',
      padding: '14px 22px',
      borderRadius: '12px',
      boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
      fontWeight: 600,
      fontSize: '14px',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      animation: 'slideInRight 0.3s ease-out'
    }}>
      <i className={isError ? "fa-solid fa-triangle-exclamation" : "fa-solid fa-trophy"}></i>
      <span>{toast.message}</span>
    </div>
  );
}

window.Toast = Toast;
