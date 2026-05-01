/** Gap with no attack traffic from same actor ends a "session" (workflow segment). */
export const DEFAULT_SESSION_GAP_MS = 30 * 60 * 1000;

const MONTH_MAP = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

/**
 * Parse common log datetime strings to epoch ms. Returns NaN if unknown.
 */
export function parseLogDateTime(s) {
  if (!s || typeof s !== 'string') return NaN;
  const t = s.trim();
  const iso = Date.parse(t);
  if (!Number.isNaN(iso)) return iso;
  const isoSpace = Date.parse(t.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d)/, '$1T$2'));
  if (!Number.isNaN(isoSpace)) return isoSpace;
  const ap = t.match(/^(\d{1,2})\/([A-Za-z]{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2})(?:\s([+-]\d{4}))?/);
  if (ap) {
    const [, day, mon, year, hh, mm, ss, tz] = ap;
    const mi = MONTH_MAP[mon.slice(0, 3).toLowerCase()];
    if (mi == null) return NaN;
    let ms = Date.UTC(+year, mi, +day, +hh, +mm, +ss);
    if (tz && tz.length >= 5) {
      const sign = tz[0] === '-' ? -1 : 1;
      const oh = +tz.slice(1, 3);
      const om = +tz.slice(3, 5);
      ms -= sign * (oh * 3600 + om * 60) * 1000;
    }
    return ms;
  }
  return NaN;
}

function sameActor(anchor, row) {
  const aIp = (anchor.ip || '').trim();
  if (aIp) return (row.ip || '').trim() === aIp;
  const aUa = (anchor.ua || '').trim();
  if (aUa) return (row.ua || '').trim() === aUa;
  return row.idx === anchor.idx;
}

/**
 * All attack rows from the same actor as anchor, split by inactivity gaps.
 * Returns the session that contains anchor (chronological attack chain).
 */
export function computeAttackWorkflow(anchor, allRows, sessionGapMs = DEFAULT_SESSION_GAP_MS) {
  const matches = allRows.filter(r => r.attacks.length > 0 && sameActor(anchor, r));
  const indexed = matches.map(row => ({
    row,
    t: parseLogDateTime(row.datetime),
    idx: row.idx,
  }));
  indexed.sort((a, b) => {
    const at = Number.isNaN(a.t) ? Number.POSITIVE_INFINITY : a.t;
    const bt = Number.isNaN(b.t) ? Number.POSITIVE_INFINITY : b.t;
    if (at !== bt) return at - bt;
    return a.idx - b.idx;
  });

  const sessions = [];
  let cur = [];
  indexed.forEach(item => {
    if (cur.length === 0) {
      cur.push(item);
      return;
    }
    const prev = cur[cur.length - 1];
    const gap = (!Number.isNaN(item.t) && !Number.isNaN(prev.t)) ? item.t - prev.t : 0;
    if (gap > sessionGapMs) {
      sessions.push(cur);
      cur = [item];
    } else {
      cur.push(item);
    }
  });
  if (cur.length) sessions.push(cur);

  const chosen =
    sessions.find(s => s.some(x => x.row.idx === anchor.idx)) ||
    (anchor.attacks?.length
      ? [{ row: anchor, t: parseLogDateTime(anchor.datetime), idx: anchor.idx }]
      : []);

  const events = chosen.map(x => x.row);
  const times = chosen.map(x => x.t).filter(v => !Number.isNaN(v));
  const tStart = times.length ? Math.min(...times) : NaN;
  const tEnd = times.length ? Math.max(...times) : NaN;

  const ip = (anchor.ip || '').trim();
  const ua = (anchor.ua || '').trim();
  let actorLabel = ip || '—';
  if (!ip && ua) {
    actorLabel = ua.length > 56 ? `${ua.slice(0, 56)}…` : ua;
  }
  if (!ip && !ua) actorLabel = 'Unknown actor';

  const si = sessions.indexOf(chosen);
  const sessionIndex = si >= 0 ? si + 1 : 0;

  return {
    events,
    tStart,
    tEnd,
    actorLabel,
    actorKind: ip ? 'ip' : ua ? 'ua' : 'none',
    sessionIndex,
    sessionTotal: sessions.length,
    gapMinutes: sessionGapMs / 60000,
  };
}

/** Horizontal position 0–100 and vertical stack index for overlapping times. */
export function layoutTimelineNodes(events, tStart, tEnd) {
  const n = events.length;
  if (!n) return [];
  const hasSpan = !Number.isNaN(tStart) && !Number.isNaN(tEnd) && tEnd > tStart;

  const raw = events.map((row, i) => {
    const t = parseLogDateTime(row.datetime);
    let leftPct;
    if (hasSpan && !Number.isNaN(t)) {
      leftPct = ((t - tStart) / (tEnd - tStart)) * 100;
    } else {
      leftPct = n === 1 ? 50 : (i / (n - 1)) * 100;
    }
    leftPct = Math.min(99.5, Math.max(0.5, leftPct));
    return { row, t, leftPct };
  });

  const bucket = p => Math.round(p.leftPct * 4) / 4;
  const stacks = new Map();
  raw.forEach(p => {
    const b = bucket(p);
    const arr = stacks.get(b) || [];
    arr.push(p);
    stacks.set(b, arr);
  });

  return raw.map(p => {
    const b = bucket(p);
    const arr = stacks.get(b);
    const stackIdx = arr.indexOf(p);
    return { ...p, stackIdx, stackMax: arr.length };
  });
}

export function formatWorkflowInstant(ms) {
  if (Number.isNaN(ms)) return '—';
  try {
    return new Date(ms).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function severityToCssVar(sev) {
  if (sev === 'critical') return 'var(--danger)';
  if (sev === 'high') return 'var(--warn)';
  if (sev === 'medium') return 'var(--purple)';
  if (sev === 'low') return 'var(--success)';
  return 'var(--accent)';
}
