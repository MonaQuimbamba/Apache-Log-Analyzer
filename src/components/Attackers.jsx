import { useMemo } from 'react';
import styles from './Attackers.module.css';

export default function Attackers({ rows }) {
  const ipStats = useMemo(() => {
    const map = {};
    rows.forEach(r => {
      const ip = r.ip || 'unknown';
      if (!map[ip]) map[ip] = { ip, total: 0, attacks: 0, types: new Set(), statuses: {}, lastSeen: '', firstSeen: '' };
      const s = map[ip];
      s.total++;
      if (r.attacks.length) {
        s.attacks++;
        r.attacks.forEach(a => s.types.add(a.label));
      }
      s.statuses[r.status] = (s.statuses[r.status] || 0) + 1;
      if (!s.lastSeen  || r.datetime > s.lastSeen)  s.lastSeen  = r.datetime;
      if (!s.firstSeen || r.datetime < s.firstSeen) s.firstSeen = r.datetime;
    });
    return Object.values(map)
      .sort((a, b) => b.attacks - a.attacks || b.total - a.total)
      .slice(0, 50);
  }, [rows]);

  const uaStats = useMemo(() => {
    const map = {};
    rows.forEach(r => {
      const ua = r.ua || 'unknown';
      if (!map[ua]) map[ua] = { ua, total: 0, attacks: 0 };
      map[ua].total++;
      if (r.attacks.length) map[ua].attacks++;
    });
    return Object.values(map).sort((a, b) => b.attacks - a.attacks).slice(0, 15);
  }, [rows]);

  return (
    <div>
      <div className={styles.sectionTitle}>Top Attacking IPs</div>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>IP / Host</th>
              <th>Total Reqs</th>
              <th>Attacks</th>
              <th>Attack Rate</th>
              <th>Attack Types</th>
              <th>First Seen</th>
              <th>Last Seen</th>
            </tr>
          </thead>
          <tbody>
            {ipStats.map(ip => {
              const rate = ip.total > 0 ? Math.round((ip.attacks / ip.total) * 100) : 0;
              const rateColor = rate > 75 ? 'var(--danger)' : rate > 30 ? 'var(--warn)' : rate > 0 ? 'var(--purple)' : 'var(--muted)';
              return (
                <tr key={ip.ip} className={styles.row}>
                  <td style={{ color: 'var(--accent)', whiteSpace: 'nowrap' }}>{ip.ip}</td>
                  <td>{ip.total.toLocaleString()}</td>
                  <td style={{ color: ip.attacks > 0 ? 'var(--danger)' : 'var(--muted)' }}>{ip.attacks}</td>
                  <td>
                    <div className={styles.rateWrap}>
                      <span style={{ color: rateColor }}>{rate}%</span>
                      <div className={styles.rateBar}>
                        <div className={styles.rateFill} style={{ width: `${rate}%`, background: rateColor }} />
                      </div>
                    </div>
                  </td>
                  <td className={styles.types}>{[...ip.types].join(', ') || '—'}</td>
                  <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap', fontSize: 11 }}>{ip.firstSeen ? ip.firstSeen.substring(0,16) : '—'}</td>
                  <td style={{ color: 'var(--muted)', whiteSpace: 'nowrap', fontSize: 11 }}>{ip.lastSeen  ? ip.lastSeen.substring(0,16)  : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className={styles.sectionTitle} style={{ marginTop: 24 }}>Top User-Agents</div>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>User-Agent</th>
              <th>Total Reqs</th>
              <th>Attacks</th>
              <th>Attack Rate</th>
            </tr>
          </thead>
          <tbody>
            {uaStats.map((u, i) => {
              const rate = u.total > 0 ? Math.round((u.attacks / u.total) * 100) : 0;
              const rateColor = rate > 75 ? 'var(--danger)' : rate > 30 ? 'var(--warn)' : 'var(--muted)';
              return (
                <tr key={i} className={styles.row}>
                  <td className={styles.uaCell}>{u.ua}</td>
                  <td>{u.total.toLocaleString()}</td>
                  <td style={{ color: u.attacks > 0 ? 'var(--danger)' : 'var(--muted)' }}>{u.attacks}</td>
                  <td style={{ color: rateColor }}>{rate}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
