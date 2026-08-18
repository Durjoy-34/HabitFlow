// Login Page Component
function LoginPage({ onLoginSuccess, setRoute, showToast }) {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await window.api.login(email, password);
      showToast('Welcome back!');
      onLoginSuccess();
      window.location.hash = '#dashboard';
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '420px', padding: '36px' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div className="brand-icon" style={{ margin: '0 auto 12px auto' }}><i className="fa-solid fa-fire-flame-curved" style={{ color: '#FFF' }}></i></div>
          <h2 style={{ fontFamily: 'Outfit', fontSize: '26px' }}>Sign in to HabitFlow</h2>
        </div>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', color: '#94A3B8', marginBottom: '6px' }}>Email</label>
            <input className="input-field" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '13px', color: '#94A3B8', marginBottom: '6px' }}>Password</label>
            <input className="input-field" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Log In</button>
        </form>
        <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '14px', color: '#94A3B8' }}>
          Don't have an account? <a href="#register" style={{ color: '#818CF8' }}>Sign up</a>
        </p>
      </div>
    </div>
  );
}

window.LoginPage = LoginPage;
