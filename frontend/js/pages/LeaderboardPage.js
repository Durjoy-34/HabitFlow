// Leaderboard Rankings Page Component
function LeaderboardPage({ user, onViewProfile }) {
  const [scope, setScope] = React.useState('global');
  const [period, setPeriod] = React.useState('all_time');
  const [data, setData] = React.useState({ rankings: [], user_rank: null });

  React.useEffect(() => {
    const fn = scope === 'global' ? window.api.getGlobalLeaderboard(period) : window.api.getFriendsLeaderboard(period);
    fn.then(setData).catch(() => {
      // Storage service rankings
      const userStats = window.storageService.getRealUserStats(user.id, user);
      const mockFriends = window.storageService.getFriendsList(user.id);
      
      const allRows = [userStats, ...mockFriends].sort((a, b) => (b.total_points || b.points || 0) - (a.total_points || a.points || 0));
      allRows.forEach((r, idx) => {
        r.rank = idx + 1;
        r.is_me = String(r.id) === String(user.id);
        r.points = r.total_points || r.points || 0;
      });

      setData({ rankings: allRows, user_rank: userStats.rank });
    });
  }, [scope, period, user]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className={`btn ${scope === 'global' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setScope('global')}>Global Rankings</button>
          <button className={`btn ${scope === 'friends' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setScope('friends')}>Friends Only</button>
        </div>
      </div>

      {/* Podium Top 3 */}
      <div className="podium-container">
        {data.rankings[1] && (
          <div className="glass-panel podium-card rank-2" style={{ cursor: 'pointer' }} onClick={() => onViewProfile && onViewProfile(data.rankings[1])}>
            <div className="podium-crown">🥈</div>
            <img src={data.rankings[1].avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${data.rankings[1].username}`} style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', margin: '0 auto 8px auto' }} />
            <div style={{ fontWeight: 700 }}>{data.rankings[1].display_name || data.rankings[1].username}</div>
            <div style={{ fontSize: '12px', color: '#F59E0B', fontWeight: 700 }}>{data.rankings[1].points} XP</div>
          </div>
        )}
        {data.rankings[0] && (
          <div className="glass-panel podium-card rank-1" style={{ cursor: 'pointer' }} onClick={() => onViewProfile && onViewProfile(data.rankings[0])}>
            <div className="podium-crown">👑</div>
            <img src={data.rankings[0].avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${data.rankings[0].username}`} style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', margin: '0 auto 8px auto', border: '2px solid #F59E0B' }} />
            <div style={{ fontWeight: 800, fontSize: '18px' }}>{data.rankings[0].display_name || data.rankings[0].username}</div>
            <div style={{ fontSize: '14px', color: '#F59E0B', fontWeight: 800 }}>{data.rankings[0].points} XP</div>
          </div>
        )}
        {data.rankings[2] && (
          <div className="glass-panel podium-card rank-3" style={{ cursor: 'pointer' }} onClick={() => onViewProfile && onViewProfile(data.rankings[2])}>
            <div className="podium-crown">🥉</div>
            <img src={data.rankings[2].avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${data.rankings[2].username}`} style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', margin: '0 auto 8px auto' }} />
            <div style={{ fontWeight: 700 }}>{data.rankings[2].display_name || data.rankings[2].username}</div>
            <div style={{ fontSize: '12px', color: '#F59E0B', fontWeight: 700 }}>{data.rankings[2].points} XP</div>
          </div>
        )}
      </div>

      {/* Rankings Table */}
      <table className="leaderboard-table">
        <tbody>
          {data.rankings.map(entry => (
            <tr 
              key={entry.user_id || entry.id} 
              className={`leaderboard-row ${entry.is_me ? 'my-row' : ''}`}
              style={{ cursor: 'pointer' }}
              onClick={() => onViewProfile && onViewProfile(entry)}
            >
              <td style={{ fontWeight: 800 }}>#{entry.rank}</td>
              <td style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img src={entry.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${entry.username}`} style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover' }} />
                <span>{entry.display_name || entry.username} {entry.is_me && '(You)'}</span>
              </td>
              <td>Lvl {entry.level}</td>
              <td>🔥 {entry.current_streak || 0}d</td>
              <td style={{ fontWeight: 800, color: '#10B981' }}>{entry.points} XP</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

window.LeaderboardPage = LeaderboardPage;
