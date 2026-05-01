import { useState } from 'react';
import Overview from './Overview';
import LogTable from './LogTable';
import Attackers from './Attackers';
import styles from './Dashboard.module.css';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'logs', label: 'Log Entries' },
  { id: 'attackers', label: 'Top Attackers' },
];

export default function Dashboard({ rows, fileName, onReset }) {
  const [tab, setTab] = useState('overview');

  const attackCount = rows.filter(r => r.attacks.length > 0).length;

  return (
    <div className={styles.dashboard}>
      <div className={styles.topBar}>
        <div className={styles.topLeft}>
          <span className={styles.logo}>◆ APACHE LOG ANALYZER</span>
          <span className={styles.fileInfo}>{fileName} · {rows.length.toLocaleString()} entries · {attackCount.toLocaleString()} attacks detected</span>
        </div>
        <button className={styles.resetBtn} onClick={onReset}>↺ New File</button>
      </div>

      <div className={styles.tabs}>
        {TABS.map(t => (
          <button
            key={t.id}
            className={`${styles.tab} ${tab === t.id ? styles.active : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className={styles.content}>
        {tab === 'overview'  && <Overview rows={rows} onDrillDown={() => setTab('logs')} />}
        {tab === 'logs'      && <LogTable rows={rows} />}
        {tab === 'attackers' && <Attackers rows={rows} />}
      </div>
    </div>
  );
}
