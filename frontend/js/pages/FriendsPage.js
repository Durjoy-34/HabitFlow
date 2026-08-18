// Social & Friends Page Component (Database-Driven)
function FriendsPage({ user, showToast, onOpenChat, onViewProfile, onUnfriend }) {
  const [friendsList, setFriendsList] = React.useState([]);
  const [pendingRequests, setPendingRequests] = React.useState([]);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [searchResults, setSearchResults] = React.useState([]);
  const [searching, setSearching] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  const loadData = React.useCallback(async () => {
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

  React.useEffect(() => {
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
                    <img 
                      src={uAvatar} 
                      style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-main)' }}>{u.display_name || u.username}</div>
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

      {/* Pending Incoming Friend Requests (Database-driven) */}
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

window.FriendsPage = FriendsPage;
