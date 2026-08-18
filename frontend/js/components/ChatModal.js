// Clean Friend Messaging Component (Database-Driven)
function ChatModal({ activeFriend, friends, user, onClose, onViewFriendProfile, onUnfriend }) {
  const [selectedFriend, setSelectedFriend] = React.useState(activeFriend || (friends && friends.length > 0 ? (friends[0].user || friends[0]) : null));
  const [messages, setMessages] = React.useState([]);
  const [inputText, setInputText] = React.useState('');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [sendError, setSendError] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const messagesEndRef = React.useRef(null);

  React.useEffect(() => {
    if (activeFriend) setSelectedFriend(activeFriend.user || activeFriend);
  }, [activeFriend]);

  const currentUserId = user ? user.id : null;
  const selectedFriendId = selectedFriend ? (selectedFriend.id || selectedFriend.user_id) : null;

  // Real Database Message Loader
  const loadMessages = React.useCallback(async () => {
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
  React.useEffect(() => {
    loadMessages();
    const interval = setInterval(() => {
      loadMessages();
    }, 3000);
    return () => clearInterval(interval);
  }, [loadMessages]);

  React.useEffect(() => {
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
                        backgroundColor: (window.getStatusColor ? window.getStatusColor(fStatus) : '#10B981'),
                        border: '2px solid #FFFFFF'
                      }}></span>
                    </div>
                    <div style={{ overflow: 'hidden', flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {f.display_name || f.username}
                      </div>
                      <div style={{ fontSize: '11px', color: (window.getStatusColor ? window.getStatusColor(fStatus) : '#10B981'), fontWeight: 600 }}>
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
                      backgroundColor: (window.getStatusColor ? window.getStatusColor(selectedFriendStatus) : '#10B981'),
                      border: '2px solid #FFFFFF'
                    }}></span>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-main)' }}>
                      {selectedFriend.display_name || selectedFriend.username}
                    </div>
                    <div style={{ fontSize: '11px', color: (window.getStatusColor ? window.getStatusColor(selectedFriendStatus) : '#10B981'), fontWeight: 700 }}>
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

window.ChatModal = ChatModal;
