// Analytics Page Component (Database-Driven)
function AnalyticsPage() {
  const [analytics, setAnalytics] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const chartRef = React.useRef(null);
  const chartInstance = React.useRef(null);

  React.useEffect(() => {
    window.api.getAnalyticsSummary()
      .then(setAnalytics)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    if (!analytics || !chartRef.current || !window.Chart) return;
    const ctx = chartRef.current.getContext('2d');

    if (chartInstance.current) {
      chartInstance.current.destroy();
    }

    const labels = analytics.weekly_trend.map(t => `${t.day} (${t.date.slice(5)})`);
    const dataRates = analytics.weekly_trend.map(t => t.rate);
    const dataCompletions = analytics.weekly_trend.map(t => t.completed);

    chartInstance.current = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Completion Rate %',
            data: dataRates,
            borderColor: '#4F46E5',
            backgroundColor: 'rgba(79, 70, 229, 0.08)',
            fill: true,
            tension: 0.35,
            yAxisID: 'y'
          },
          {
            label: 'Completed Habits Count',
            data: dataCompletions,
            borderColor: '#10B981',
            backgroundColor: 'rgba(16, 185, 129, 0.08)',
            fill: false,
            tension: 0.35,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: '#0F172A', font: { family: 'Inter', weight: 600 } } }
        },
        scales: {
          x: { ticks: { color: '#64748B' }, grid: { color: '#E2E8F0' } },
          y: { min: 0, max: 100, ticks: { color: '#64748B', callback: v => `${v}%` }, grid: { color: '#E2E8F0' } },
          y1: { position: 'right', min: 0, ticks: { color: '#64748B', stepSize: 1 }, grid: { display: false } }
        }
      }
    });

    return () => {
      if (chartInstance.current) chartInstance.current.destroy();
    };
  }, [analytics]);

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'Outfit', fontSize: '22px', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
          Relational Database Analytics
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '2px' }}>
          Real-time metrics computed via SQL aggregate queries (COUNT, GROUP BY, JOIN).
        </p>
      </div>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Computing database analytics...</p>
      ) : analytics && (
        <>
          <div className="db-stats-grid">
            <div className="db-stat-card">
              <div className="label">Total Habits</div>
              <div className="value">{analytics.total_habits}</div>
              <div className="subtext">{analytics.active_habits} active</div>
            </div>
            <div className="db-stat-card">
              <div className="label">Completed Today</div>
              <div className="value" style={{ color: '#059669' }}>{analytics.completed_today}</div>
              <div className="subtext">{analytics.completion_rate}% today's rate</div>
            </div>
            <div className="db-stat-card">
              <div className="label">Total DB Logs</div>
              <div className="value">{analytics.total_habit_logs}</div>
              <div className="subtext">Recorded in habit_logs</div>
            </div>
            <div className="db-stat-card">
              <div className="label">Current Streak</div>
              <div className="value" style={{ color: '#D97706' }}>{analytics.current_streak}d</div>
              <div className="subtext">Longest: {analytics.longest_streak}d</div>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '24px', marginBottom: '20px' }}>
            <h3 style={{ fontFamily: 'Outfit', fontSize: '17px', fontWeight: 700, marginBottom: '16px', color: 'var(--text-main)' }}>
              Past 7 Days Habit Completion Trend (SQL GROUP BY Date)
            </h3>
            <canvas ref={chartRef} height="90"></canvas>
          </div>

          {analytics.db_table_counts && (
            <div className="glass-panel" style={{ padding: '20px' }}>
              <h4 style={{ fontFamily: 'Outfit', fontSize: '15px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-main)' }}>
                Relational Database Table Scale Overview
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
                {Object.entries(analytics.db_table_counts).map(([tbl, cnt]) => (
                  <div key={tbl} style={{ padding: '10px', background: 'var(--bg-card-subtle)', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>{tbl}</div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary)', marginTop: '2px' }}>{cnt} rows</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

window.AnalyticsPage = AnalyticsPage;
