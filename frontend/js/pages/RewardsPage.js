// Rewards Store & Badges Page Component
function RewardsPage({ user, setUser, showToast }) {
  const [rewards, setRewards] = React.useState([]);
  const [badges, setBadges] = React.useState([]);
  const [filter, setFilter] = React.useState('all'); // 'all', 'unlocked', 'locked'
  const [loading, setLoading] = React.useState(true);

  const loadData = async () => {
    try {
      const [r, b] = await Promise.all([
        window.api.getRewards(),
        window.api.getBadges()
      ]);
      setRewards(r || []);
      setBadges(b || []);
    } catch (e) {
      console.error("Error loading rewards and badges:", e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => { loadData(); }, [user]);

  const handleRedeem = async (reward) => {
    try {
      const res = await window.api.redeemReward(reward.id);
      showToast(res.message || `Redeemed ${reward.name}!`);
      setUser(prev => ({ ...prev, total_points: res.remaining_points }));
      loadData();
    } catch (e) {
      showToast(e.message || 'Cannot redeem reward', 'error');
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
      {/* Header Banner */}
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
          Available Balance: <strong>{user ? (user.total_points || 0) : 0} XP</strong>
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

          {/* Filter Pills */}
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

      {/* Redeemable Rewards Store */}
      <div>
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
    </div>
  );
}

window.RewardsPage = RewardsPage;
