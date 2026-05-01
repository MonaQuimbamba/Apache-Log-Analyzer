import { useState, useMemo, useEffect } from 'react';
import AttackWorkflow from './AttackWorkflow';
import styles from './LogTable.module.css';

const PAGE_SIZE = 100;

const EMPTY_COL_FILTERS = {
  row: '',
  datetime: '',
  ip: '',
  request: '',
  status: '',
  attack: '',
};

/** Case-insensitive substring match. Leading `!` negates (row must NOT contain the rest). */
function matchesTextFilter(hay, filterRaw) {
  const t = String(filterRaw ?? '').trim();
  if (!t) return true;
  const negate = t.startsWith('!');
  const needle = negate ? t.slice(1).trim() : t;
  if (!needle) return true;
  const hit = (hay ?? '').toString().toLowerCase().includes(needle.toLowerCase());
  return negate ? !hit : hit;
}

function AttackBadge({ attack }) {
  return (
    <span
      className={styles.badge}
      style={{ color: attack.color, borderColor: attack.color, background: attack.bgColor }}
    >
      {attack.label}
    </span>
  );
}

function StatusCode({ code }) {
  const c = parseInt(code);
  const color = c >= 500 ? 'var(--danger)' : c >= 400 ? 'var(--warn)' : c >= 300 ? 'var(--accent)' : 'var(--success)';
  return <span style={{ color, whiteSpace: 'nowrap' }}>{code || '—'}</span>;
}

function DetailPanel({ row, onClose, onOpenWorkflow }) {
  if (!row) return null;
  const decodedDiff = row.decoded !== row.request;

  return (
    <div className={styles.detailPanel}>
      <div className={styles.detailHeader}>
        <span id="entry-detail-title">Entry #{row.row} — Detail</span>
        <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>
      </div>
      {row.attacks.length > 0 && onOpenWorkflow && (
        <button type="button" className={styles.workflowLink} onClick={() => onOpenWorkflow(row)}>
          View attack workflow (timeline graph)
        </button>
      )}
      <div className={styles.detailGrid}>
        <span className={styles.dk}>IP / Host</span>
        <span className={styles.dv} style={{ color: 'var(--accent)' }}>{row.ip || '—'}</span>

        <span className={styles.dk}>Datetime</span>
        <span className={styles.dv}>{row.datetime || '—'}</span>

        <span className={styles.dk}>Status</span>
        <span className={styles.dv}><StatusCode code={row.status} /></span>

        <span className={styles.dk}>Bytes</span>
        <span className={styles.dv} style={{ color: 'var(--muted)' }}>{row.bytes || '—'}</span>

        <span className={styles.dk}>Request</span>
        <code className={`${styles.dv} ${styles.code}`}>{row.request}</code>

        {decodedDiff && (
          <>
            <span className={styles.dk}>URL Decoded</span>
            <code className={`${styles.dv} ${styles.code}`} style={{ color: 'var(--warn)' }}>{row.decoded}</code>
          </>
        )}

        <span className={styles.dk}>Referer</span>
        <span className={styles.dv} style={{ color: 'var(--muted)' }}>{row.referer || '—'}</span>

        <span className={styles.dk}>User-Agent</span>
        <span className={styles.dv} style={{ color: 'var(--muted)' }}>{row.ua || '—'}</span>
      </div>

      {row.attacks.length > 0 ? (
        row.attacks.map(a => (
          <div key={a.id} className={styles.attackBox} style={{ borderLeftColor: a.color }}>
            <div className={styles.attackTitle} style={{ color: a.color }}>
              ⚠ {a.label.toUpperCase()} — {a.severity.toUpperCase()}
            </div>
            <div className={styles.attackDesc}>{a.desc}</div>
          </div>
        ))
      ) : (
        <div className={styles.clean}>✓ No attack patterns detected in this request.</div>
      )}
    </div>
  );
}

export default function LogTable({ rows }) {
  const [search, setSearch]       = useState('');
  const [attackFilter, setAttackFilter] = useState('');
  const [typeFilter, setTypeFilter]     = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage]           = useState(1);
  const [selectedRow, setSelectedRow]   = useState(null);
  const [workflowAnchor, setWorkflowAnchor] = useState(null);
  const [colFilters, setColFilters] = useState(() => ({ ...EMPTY_COL_FILTERS }));

  const allTypes = useMemo(() => {
    const set = new Set();
    rows.forEach(r => r.attacks.forEach(a => set.add(a.label)));
    return [...set].sort();
  }, [rows]);

  const allStatuses = useMemo(() => {
    const set = new Set(rows.map(r => r.status).filter(Boolean));
    return [...set].sort();
  }, [rows]);

  const filtered = useMemo(() => {
    return rows.filter(r => {
      const searchHay = r.request + r.ip + r.ua + r.decoded + r.datetime;
      if (!matchesTextFilter(searchHay, search)) return false;

      if (attackFilter === 'attack' && r.attacks.length === 0) return false;
      if (attackFilter === 'clean'  && r.attacks.length > 0)   return false;
      if (typeFilter && !r.attacks.find(a => a.label === typeFilter)) return false;
      if (statusFilter && r.status !== statusFilter) return false;

      if (!matchesTextFilter(String(r.row), colFilters.row)) return false;
      if (!matchesTextFilter(r.datetime, colFilters.datetime)) return false;
      if (!matchesTextFilter(r.ip, colFilters.ip)) return false;
      if (!matchesTextFilter(`${r.request} ${r.decoded}`, colFilters.request)) return false;
      if (!matchesTextFilter(r.status, colFilters.status)) return false;

      const attackHay = r.attacks.length
        ? r.attacks.map(a => a.label).join(' ')
        : 'clean';
      if (!matchesTextFilter(attackHay, colFilters.attack)) return false;

      return true;
    });
  }, [rows, search, attackFilter, typeFilter, statusFilter, colFilters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows   = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function applySearch(v) { setSearch(v); setPage(1); }
  function applyFilter(setter) { return e => { setter(e.target.value); setPage(1); }; }

  function setColFilter(key, value) {
    setColFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  }

  const hasColFilters = Object.values(colFilters).some(Boolean);

  function handleRowClick(row) {
    setSelectedRow(prev => prev?.idx === row.idx ? null : row);
  }

  useEffect(() => {
    const open = selectedRow || workflowAnchor;
    if (!open) return;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (workflowAnchor) setWorkflowAnchor(null);
      else setSelectedRow(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedRow, workflowAnchor]);

  return (
    <div className={styles.root}>
      <div className={styles.filterBar}>
        <input
          className={styles.searchInput}
          placeholder="Search IP, request, UA… (prefix ! to exclude, e.g. !200)"
          value={search}
          onChange={e => applySearch(e.target.value)}
        />
        <select className={styles.select} value={attackFilter} onChange={applyFilter(setAttackFilter)}>
          <option value="">All entries</option>
          <option value="attack">Attacks only</option>
          <option value="clean">Clean only</option>
        </select>
        <select className={styles.select} value={typeFilter} onChange={applyFilter(setTypeFilter)}>
          <option value="">All types</option>
          {allTypes.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className={styles.select} value={statusFilter} onChange={applyFilter(setStatusFilter)}>
          <option value="">All status</option>
          {allStatuses.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <span className={styles.countLabel}>{filtered.length.toLocaleString()} entries</span>
        {hasColFilters && (
          <button
            type="button"
            className={styles.clearColBtn}
            onClick={() => {
              setColFilters({ ...EMPTY_COL_FILTERS });
              setPage(1);
            }}
          >
            Clear column filters
          </button>
        )}
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>Datetime</th>
              <th>IP / Host</th>
              <th>Request</th>
              <th>Status</th>
              <th>Attack</th>
              <th className={styles.thWorkflow}>Workflow</th>
            </tr>
            <tr className={styles.filterRow}>
              <th className={styles.thFilterCell}>
                <input
                  type="text"
                  className={styles.colFilterInput}
                  value={colFilters.row}
                  onChange={e => setColFilter('row', e.target.value)}
                  placeholder="Filter…"
                  aria-label="Filter by log row number"
                />
              </th>
              <th className={styles.thFilterCell}>
                <input
                  type="text"
                  className={styles.colFilterInput}
                  value={colFilters.datetime}
                  onChange={e => setColFilter('datetime', e.target.value)}
                  placeholder="Filter…"
                  aria-label="Filter by datetime"
                />
              </th>
              <th className={styles.thFilterCell}>
                <input
                  type="text"
                  className={styles.colFilterInput}
                  value={colFilters.ip}
                  onChange={e => setColFilter('ip', e.target.value)}
                  placeholder="Filter…"
                  aria-label="Filter by IP or host"
                />
              </th>
              <th className={styles.thFilterCell}>
                <input
                  type="text"
                  className={styles.colFilterInput}
                  value={colFilters.request}
                  onChange={e => setColFilter('request', e.target.value)}
                  placeholder="Request / decoded…"
                  aria-label="Filter by request or decoded URL"
                />
              </th>
              <th className={styles.thFilterCell}>
                <input
                  type="text"
                  className={styles.colFilterInput}
                  value={colFilters.status}
                  onChange={e => setColFilter('status', e.target.value)}
                  placeholder="e.g. !200"
                  aria-label="Filter by HTTP status code; prefix ! to exclude"
                />
              </th>
              <th className={styles.thFilterCell}>
                <input
                  type="text"
                  className={styles.colFilterInput}
                  value={colFilters.attack}
                  onChange={e => setColFilter('attack', e.target.value)}
                  placeholder="Type or clean…"
                  aria-label="Filter by attack type or clean"
                />
              </th>
              <th className={styles.thWorkflow} aria-hidden="true" />
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr><td colSpan={7} className={styles.noData}>No entries match current filters</td></tr>
            ) : pageRows.map(r => {
              const isSelected = selectedRow?.idx === r.idx;
              const topSev = r.attacks[0]?.severity;
              const sevColor = topSev === 'critical' ? 'var(--danger)' : topSev === 'high' ? 'var(--warn)' : topSev === 'medium' ? 'var(--purple)' : topSev === 'low' ? 'var(--success)' : null;
              const decodedDiff = r.decoded !== r.request;
              return (
                <tr
                  key={r.idx}
                  className={`${styles.row} ${isSelected ? styles.selected : ''}`}
                  onClick={() => handleRowClick(r)}
                >
                  <td className={styles.tdRow}>
                    {sevColor && <span className={styles.sevDot} style={{ background: sevColor, boxShadow: topSev === 'critical' ? `0 0 4px ${sevColor}` : 'none' }} />}
                    {r.row}
                  </td>
                  <td className={styles.tdTime}>{r.datetime ? r.datetime.substring(0, 16).replace('T', ' ') : '—'}</td>
                  <td className={styles.tdIp}>{r.ip || '—'}</td>
                  <td className={styles.tdRequest}>
                    <div>{r.request}</div>
                    {decodedDiff && <div className={styles.decoded}>↳ {r.decoded}</div>}
                  </td>
                  <td><StatusCode code={r.status} /></td>
                  <td className={styles.tdAttack}>
                    {r.attacks.length === 0
                      ? <span className={styles.clean}>clean</span>
                      : r.attacks.map(a => <AttackBadge key={a.id} attack={a} />)
                    }
                  </td>
                  <td className={styles.tdWorkflow} onClick={e => e.stopPropagation()}>
                    {r.attacks.length > 0 ? (
                      <button
                        type="button"
                        className={styles.workflowBtn}
                        onClick={() => setWorkflowAnchor(r)}
                      >
                        Workflow
                      </button>
                    ) : (
                      <span className={styles.clean}>—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className={styles.pagination}>
        <span className={styles.pageInfo}>
          {filtered.length === 0 ? '0' : `${((page-1)*PAGE_SIZE)+1}–${Math.min(page*PAGE_SIZE, filtered.length)}`} of {filtered.length.toLocaleString()}
        </span>
        <button className={styles.pageBtn} disabled={page <= 1} onClick={() => setPage(1)}>«</button>
        <button className={styles.pageBtn} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹</button>
        <span className={styles.pageInfo}>Page {page} / {totalPages}</span>
        <button className={styles.pageBtn} disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>›</button>
        <button className={styles.pageBtn} disabled={page >= totalPages} onClick={() => setPage(totalPages)}>»</button>
      </div>

      {selectedRow && (
        <>
          <button
            type="button"
            className={styles.backdrop}
            aria-label="Close entry detail"
            onClick={() => setSelectedRow(null)}
          />
          <aside
            className={styles.drawer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="entry-detail-title"
          >
            <div className={styles.drawerInner}>
              <DetailPanel
                row={selectedRow}
                onClose={() => setSelectedRow(null)}
                onOpenWorkflow={r => setWorkflowAnchor(r)}
              />
            </div>
          </aside>
        </>
      )}

      {workflowAnchor && (
        <AttackWorkflow
          anchor={workflowAnchor}
          allRows={rows}
          onClose={() => setWorkflowAnchor(null)}
        />
      )}
    </div>
  );
}
