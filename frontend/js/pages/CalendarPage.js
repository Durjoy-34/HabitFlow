// Calendar & Contribution Heatmap Page Component
function CalendarPage() {
  const [heatmap, setHeatmap] = React.useState([]);
  const [selectedCell, setSelectedCell] = React.useState(null);

  React.useEffect(() => {
    window.api.getCalendarHeatmap(null, 365).then(setHeatmap).catch(console.error);
  }, []);

  return (
    <div>
      <div className="glass-panel" style={{ padding: '24px', marginBottom: '28px' }}>
        <h3 style={{ fontFamily: 'Outfit', fontSize: '20px', marginBottom: '8px' }}> Contribution Heatmap</h3>
        <p style={{ color: '#94A3B8', fontSize: '14px' }}>Your daily habit completion intensity over the past 365 days.</p>

        <div className="heatmap-container">
          <div className="heatmap-grid">
            {heatmap.map((cell, idx) => (
              <div
                key={idx}
                className={`heatmap-cell level-${cell.level}`}
                title={`${cell.date}: ${cell.completed_count} habits completed (+${cell.points} XP)`}
                onClick={() => setSelectedCell(cell)}
              />
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '16px', fontSize: '12px', color: '#94A3B8' }}>
          <span>Less</span>
          <span className="heatmap-cell level-0" style={{ display: 'inline-block' }}></span>
          <span className="heatmap-cell level-1" style={{ display: 'inline-block' }}></span>
          <span className="heatmap-cell level-2" style={{ display: 'inline-block' }}></span>
          <span className="heatmap-cell level-3" style={{ display: 'inline-block' }}></span>
          <span className="heatmap-cell level-4" style={{ display: 'inline-block' }}></span>
          <span>More</span>
        </div>
      </div>

      {selectedCell && (
        <div className="glass-panel" style={{ padding: '20px' }}>
          <h4>Details for {selectedCell.date}</h4>
          <p style={{ color: '#94A3B8', marginTop: '4px' }}>
            {selectedCell.completed_count} habits completed, yielding {selectedCell.points} XP.
          </p>
        </div>
      )}
    </div>
  );
}

window.CalendarPage = CalendarPage;
