import { useMemo } from 'react';
import styles from './Overview.module.css';

export default function Overview({ rows, onDrillDown }) {
  const stats = useMemo(() => {
    const attacks  = rows.filter(r => r.attacks.length > 0);
    const critical = attacks.filter(r => r.attacks[0]?.severity === 'critical');
    const high     = attacks.filter(r => r.attacks[0]?.severity === 'high');
    const medium   = attacks.filter(r => r.attacks[0]?.severity === 'medium');
    const ips      = new Set(rows.map(r => r.ip).filter(Boolean));

    const typeCounts = {};
    rows.forEach(r => r.attacks.forEach(a => {
      typeCounts[a.id] = typeCounts[a.id] || { ...a, count: 0 };
      typeCounts[a.id].count++;
    }));

    const byTime = {};
    rows.forEach(r => {
      const key = r.datetime.substring(0, 13) || 'unknown';
      if (!byTime[key]) byTime[key] = { total: 0, attacks: 0 };
      byTime[key].total++;
      if (r.attacks.length) byTime[key].attacks++;
    });

    const statusCounts = {};
    rows.forEach(r => {
      const s = r.status || 'unknown';
      statusCounts[s] = (statusCounts[s] || 0) + 1;
    });

    return { attacks, critical, high, medium, ips, typeCounts, byTime, statusCounts };
  }, [rows]);

  const timeKeys = Object.keys(stats.byTime).sort();
  const maxTotal = Math.max(...Object.values(stats.byTime).map(v => v.total), 1);

  const topTypes = Object.values(stats.typeCounts).sort((a, b) => b.count - a.count);

  return (
    <div>
      {/* Stat cards */}
      <div className={styles.statsGrid}>
        {[
          { label: 'Total Requests',    value: rows.length.toLocaleString(),              color: 'var(--accent)' },
          { label: 'Attacks Detected',  value: stats.attacks.length.toLocaleString(),     color: 'var(--danger)' },
          { label: 'Critical',          value: stats.critical.length.toLocaleString(),    color: 'var(--danger)' },
          { label: 'High',              value: stats.high.length.toLocaleString(),        color: 'var(--warn)' },
          { label: 'Medium',            value: stats.medium.length.toLocaleString(),      color: 'var(--purple)' },
          { label: 'Clean Requests',    value: (rows.length - stats.attacks.length).toLocaleString(), color: 'var(--success)' },
          { label: 'Unique IPs',        value: stats.ips.size.toLocaleString(),           color: 'var(--accent)' },
          { label: 'Attack Rate',       value: rows.length ? Math.round((stats.attacks.length / rows.length) * 100) + '%' : '0%', color: 'var(--warn)' },
        ].map(s => (
          <div key={s.label} className={styles.statCard}>
            <div className={styles.statLabel}>{s.label}</div>
            <div className={styles.statValue} style={{ color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Attack types */}
      <div className={styles.sectionTitle}>Attack Types Detected</div>
      {topTypes.length === 0 ? (
        <div className={styles.clean}>✓ No attack patterns detected in this log file</div>
      ) : (
        <div className={styles.typeGrid}>
          {topTypes.map(a => (
            <button
              key={a.id}
              className={styles.typeCard}
              style={{ borderColor: a.color }}
              onClick={onDrillDown}
            >
              <div className={styles.typeCount} style={{ color: a.color }}>{a.count}</div>
              <div className={styles.typeLabel}>{a.label}</div>
              <div className={styles.typeSev} style={{ color: a.color, opacity: 0.7 }}>{a.severity}</div>
            </button>
          ))}
        </div>
      )}

      {/* Timeline */}
      {timeKeys.length > 1 && (
        <>
          <div className={styles.sectionTitle}>Request Timeline</div>
          <div className={styles.timelineWrap}>
            <div className={styles.timelineChart}>
              {timeKeys.map(k => {
                const v = stats.byTime[k];
                const h = Math.max(4, Math.round((v.total / maxTotal) * 80));
                const attackRatio = v.attacks / v.total;
                const color = attackRatio > 0.5 ? 'var(--danger)' : attackRatio > 0 ? 'var(--warn)' : 'var(--surface2)';
                return (
                  <div
                    key={k}
                    className={styles.timeBar}
                    style={{ height: h, background: color }}
                    title={`${k}\n${v.total} requests · ${v.attacks} attacks`}
                  />
                );
              })}
            </div>
            <div className={styles.timelineLegend}>
              <span style={{ color: 'var(--danger)' }}>■ High attack density</span>
              <span style={{ color: 'var(--warn)' }}>■ Some attacks</span>
              <span style={{ color: 'var(--muted)' }}>■ Clean traffic</span>
              <span style={{ color: 'var(--muted)', marginLeft: 'auto' }}>Each bar = 1 hour bucket</span>
            </div>
          </div>
        </>
      )}

      {/* Status code breakdown */}
      <div className={styles.sectionTitle}>HTTP Status Distribution</div>
      <div className={styles.statusGrid}>
        {Object.entries(stats.statusCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 12)
          .map(([code, count]) => {
            const c = parseInt(code);
            const color = c >= 500 ? 'var(--danger)' : c >= 400 ? 'var(--warn)' : c >= 300 ? 'var(--accent)' : 'var(--success)';
            return (
              <div key={code} className={styles.statusCard}>
                <span className={styles.statusCode} style={{ color }}>{code}</span>
                <span className={styles.statusCount}>{count.toLocaleString()}</span>
              </div>
            );
          })}
      </div>
    </div>
  );
}
