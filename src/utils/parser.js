import { ATTACK_RULES, SEVERITY_ORDER } from './attackRules';

export function decodeUrl(str) {
  let decoded = str;
  try {
    for (let i = 0; i < 4; i++) {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    }
  } catch (_) {}
  return decoded;
}

export function detectAttacks(request, ua) {
  const combined = (request || '') + ' ' + (ua || '');
  const decoded = decodeUrl(combined);
  const attacks = [];

  for (const rule of ATTACK_RULES) {
    for (const pat of rule.patterns) {
      if (pat.test(decoded) || pat.test(combined)) {
        if (!attacks.find(a => a.id === rule.id)) {
          attacks.push({ id: rule.id, label: rule.label, severity: rule.severity, desc: rule.desc, color: rule.color, bgColor: rule.bgColor });
        }
        break;
      }
    }
  }

  attacks.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  return attacks;
}

function parseCSVLine(line) {
  const result = [];
  let cur = '';
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuote && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuote = !inQuote;
    } else if (c === ',' && !inQuote) {
      result.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  result.push(cur);
  return result;
}

export function parseCSV(text) {
  const lines = text.split('\n');
  if (lines.length < 2) return [];
  const headers = parseCSVLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const vals = parseCSVLine(line);
    const obj = {};
    headers.forEach((h, idx) => { obj[h.trim()] = (vals[idx] || '').trim(); });
    rows.push(obj);
  }
  return rows;
}

export function normalize(raw) {
  return raw.map((r, idx) => {
    const request  = r['Request']        || r['request']      || '';
    const ua       = r['User-Agent']     || r['User_Agent']   || r['UserAgent'] || r['useragent'] || '';
    const dt       = r['DateTime']       || r['datetime']     || r['date']      || r['Date']      || '';
    const ip       = r['RemoteHostName'] || r['RemoteHost']   || r['host']      || r['ip']        || '';
    const status   = r['StatusCode']     || r['Status']       || r['status']    || '';
    const row      = r['LogRow']         || r['Row']          || String(idx + 1);
    const bytes    = r['BytesSent']      || r['bytes']        || '';
    const referer  = r['Referer']        || r['referer']      || '';
    const attacks  = detectAttacks(request, ua);
    const decoded  = decodeUrl(request);
    return { idx: idx + 1, row, ip, datetime: dt, request, decoded, status, ua, bytes, referer, attacks, raw: r };
  });
}
