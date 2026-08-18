// Habits Management Page Component with Completed Habit Deletion
function HabitsPage({ user, setUser, showToast }) {
  const [habits, setHabits] = React.useState([]);
  const [showModal, setShowModal] = React.useState(false);
  const [editHabit, setEditHabit] = React.useState(null);
  const [formData, setFormData] = React.useState({
    title: '', icon: '✨', category: 'health', target_count: 1, color: '#10B981'
  });

  const loadHabits = async () => {
    try {
      const data = await window.api.getHabits(true);
      setHabits(data);
      // Sync local storage habits
      if (user && user.id) {
        window.storageService.saveUserHabits(user.id, data);
      }
    } catch (e) {
      if (user && user.id) {
        const localHabits = window.storageService.getUserHabits(user.id);
        setHabits(localHabits);
      }
    }
  };

  React.useEffect(() => { loadHabits(); }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await window.api.createHabit(formData);
      showToast('New habit created!');
    } catch (err) {
      if (user && user.id) {
        window.storageService.addUserHabit(user.id, formData);
        showToast('New habit created!');
      }
    }
    setShowModal(false);
    setEditHabit(null);
    setFormData({ title: '', icon: '✨', category: 'health', target_count: 1, color: '#10B981' });
    loadHabits();
  };

  const openEdit = (habit) => {
    setEditHabit(habit);
    setFormData({
      title: habit.title,
      icon: habit.icon,
      category: habit.category,
      target_count: habit.target_count,
      color: habit.color
    });
    setShowModal(true);
  };

  const handleArchive = async (id, isArchived) => {
    try {
      await window.api.updateHabit(id, { is_archived: !isArchived });
    } catch (e) {
      console.log('Archived locally');
    }
    showToast(isArchived ? 'Habit unarchived!' : 'Habit archived!');
    loadHabits();
  };

  // DELETE HABIT (Works for Active & Completed Habits alike!)
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this habit? All related statistics and history for this habit will be removed.')) {
      return;
    }

    try {
      await window.api.deleteHabit(id, true);
    } catch (err) {
      console.log('Habit deleted locally');
    }

    if (user && user.id) {
      window.storageService.deleteUserHabit(user.id, id);
    }

    showToast('Habit deleted successfully!');
    loadHabits();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontFamily: 'Outfit', fontSize: '24px', fontWeight: 800 }}>Manage Habits</h2>
        <button className="btn btn-primary" onClick={() => { setEditHabit(null); setShowModal(true); }}>
          <i className="fa-solid fa-plus"></i> New Habit
        </button>
      </div>

      <div className="habits-grid">
        {habits.map(h => (
          <div key={h.id} className="glass-panel habit-card" style={{ opacity: h.is_archived ? 0.6 : 1, '--category-color': h.color }}>
            <div>
              <div className="habit-header">
                <div className="habit-icon-title">
                  <div className="habit-icon">{h.icon}</div>
                  <div className="habit-title-box">
                    <div className="title">
                      {h.title} {h.is_archived && <span style={{ fontSize: '11px', color: '#EF4444' }}>(Archived)</span>}
                    </div>
                    <div className="category-tag">{h.category}</div>
                  </div>
                </div>
                <div className="streak-badge"><i className="fa-solid fa-fire"></i> {h.current_streak || 0}d</div>
              </div>
            </div>

            {/* Action Controls Including Delete */}
            <div className="habit-footer" style={{ marginTop: '16px', gap: '6px' }}>
              <button className="btn btn-secondary" style={{ flex: 1, padding: '6px 8px', fontSize: '12px' }} onClick={() => openEdit(h)}>
                <i className="fa-solid fa-pen"></i> Edit
              </button>
              <button className="btn btn-secondary" style={{ flex: 1, padding: '6px 8px', fontSize: '12px' }} onClick={() => handleArchive(h.id, h.is_archived)}>
                <i className="fa-solid fa-box-archive"></i> {h.is_archived ? 'Unarchive' : 'Archive'}
              </button>
              <button 
                className="btn btn-secondary" 
                style={{ flex: 1, padding: '6px 8px', fontSize: '12px', color: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.3)' }} 
                onClick={() => handleDelete(h.id)}
                title="Delete Habit permanently"
              >
                <i className="fa-solid fa-trash"></i> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="glass-panel modal-body" onClick={e => e.stopPropagation()}>
            <h3 style={{ fontFamily: 'Outfit', fontSize: '20px', marginBottom: '20px' }}>{editHabit ? 'Edit Habit' : 'Create New Habit'}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', color: '#94A3B8', marginBottom: '6px' }}>Habit Title</label>
                <input className="input-field" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required placeholder="e.g., Read 20 pages" />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: '13px', color: '#94A3B8', marginBottom: '6px' }}>Emoji Icon</label>
                  <input className="input-field" value={formData.icon} onChange={e => setFormData({ ...formData, icon: e.target.value })} required />
                </div>
                <div style={{ flex: 2 }}>
                  <label style={{ display: 'block', fontSize: '13px', color: '#94A3B8', marginBottom: '6px' }}>Category</label>
                  <select className="input-field" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                    <option value="health">Health 🌱</option>
                    <option value="study">Study 📚</option>
                    <option value="fitness">Fitness 🏋️</option>
                    <option value="mindfulness">Mindfulness 🧘</option>
                    <option value="custom">Custom ✨</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', color: '#94A3B8', marginBottom: '6px' }}>Color Tag</label>
                <input type="color" value={formData.color} onChange={e => setFormData({ ...formData, color: e.target.value })} style={{ width: '100%', height: '40px', borderRadius: '8px', border: 'none', cursor: 'pointer' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Habit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

window.HabitsPage = HabitsPage;
