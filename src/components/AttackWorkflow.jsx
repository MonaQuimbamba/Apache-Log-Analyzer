import {
  computeAttackWorkflow,
  layoutTimelineNodes,
  formatWorkflowInstant,
  severityToCssVar,
  parseLogDateTime,
} from '../utils/attackWorkflow';
import styles from './AttackWorkflow.module.css';

export default function AttackWorkflow({ anchor, allRows, onClose }) {
  if (!anchor) return null;

  const wf = computeAttackWorkflow(anchor, allRows);
  const nodes = layoutTimelineNodes(wf.events, wf.tStart, wf.tEnd);
  const durationMs =
    !Number.isNaN(wf.tStart) && !Number.isNaN(wf.tEnd) ? Math.max(0, wf.tEnd - wf.tStart) : 0;
  const durationLabel =
    durationMs < 1000
      ? `${wf.events.length} event(s)`
      : durationMs < 60000
        ? `${Math.round(durationMs / 1000)}s span`
        : `${Math.round(durationMs / 60000)} min span`;

  return (
    <>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="Close workflow"
        onClick={onClose}
      />
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wf-title"
      >
        <div className={styles.header}>
          <div>
            <div id="wf-title" className={styles.title}>
              Attack workflow
            </div>
            <div className={styles.sub}>
              {wf.actorKind === 'ip' ? 'IP / host' : wf.actorKind === 'ua' ? 'User-Agent' : 'Actor'}:{' '}
              <span style={{ color: 'var(--accent)' }}>{wf.actorLabel}</span>
              {wf.sessionTotal > 1 && wf.sessionIndex > 0 && (
                <>
                  <br />
                  Session {wf.sessionIndex} of {wf.sessionTotal} (gaps &gt; {wf.gapMinutes} min start a new
                  session)
                </>
              )}
            </div>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className={styles.body}>
          {wf.events.length === 0 ? (
            <div className={styles.empty}>No related attack events for this entry.</div>
          ) : (
            <>
              <div className={styles.summary}>
                <span>
                  <strong>{wf.events.length}</strong> attack events in this chain
                </span>
                <span>
                  <strong>{durationLabel}</strong>
                </span>
                <span>
                  Start: <strong>{formatWorkflowInstant(wf.tStart)}</strong>
                </span>
                <span>
                  End: <strong>{formatWorkflowInstant(wf.tEnd)}</strong>
                </span>
              </div>

              <div className={styles.graphSection}>
                <div className={styles.graphLabel}>Timeline (begin → end)</div>
                <div className={styles.graph}>
                  <div className={styles.axisLine} />
                  <div className={styles.startCap} title="First event in chain" />
                  <div className={styles.endCap} title="Last event in chain" />
                  {nodes.map(({ row, leftPct, stackIdx, t }) => {
                    const isAnchor = row.idx === anchor.idx;
                    const sev = row.attacks[0]?.severity;
                    const color = severityToCssVar(sev);
                    const baseLift = 18;
                    const lift = stackIdx * baseLift;
                    return (
                      <div
                        key={row.idx}
                        className={`${styles.node} ${isAnchor ? styles.nodeAnchor : ''}`}
                        style={{
                          left: `${leftPct}%`,
                          marginTop: `${-6 - lift}px`,
                          background: color,
                        }}
                        title={`#${row.row} · ${formatWorkflowInstant(t)} · ${row.attacks.map(a => a.label).join(', ')}`}
                      />
                    );
                  })}
                </div>
                <div className={styles.timeLabels}>
                  <span>Start</span>
                  <span>End</span>
                </div>
                <div className={styles.legend}>
                  <span>
                    <span className={styles.dot} style={{ background: 'var(--accent)' }} />
                    Chain bounds
                  </span>
                  <span>
                    <span className={styles.dot} style={{ background: 'var(--danger)' }} />
                    Last event
                  </span>
                  <span>
                    <span className={styles.dot} style={{ border: '2px solid var(--accent)', background: 'var(--warn)' }} />
                    Selected entry
                  </span>
                </div>
              </div>

              <div className={styles.listTitle}>Chronological events</div>
              <div className={styles.eventList}>
                {wf.events.map(row => {
                  const isAnchor = row.idx === anchor.idx;
                  const t = parseLogDateTime(row.datetime);
                  return (
                    <div
                      key={row.idx}
                      className={`${styles.eventCard} ${isAnchor ? styles.eventCardAnchor : ''}`}
                    >
                      <div className={styles.eventTime}>
                        {Number.isNaN(t) ? row.datetime || '—' : formatWorkflowInstant(t)}
                        <div style={{ marginTop: 4, opacity: 0.8 }}>Row #{row.row}</div>
                      </div>
                      <div>
                        <div className={styles.eventBadges}>
                          {row.attacks.map(a => (
                            <span
                              key={a.id}
                              className={styles.badge}
                              style={{
                                color: a.color,
                                borderColor: a.color,
                                background: a.bgColor,
                              }}
                            >
                              {a.label}
                            </span>
                          ))}
                        </div>
                        <div className={styles.req}>{row.request}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
