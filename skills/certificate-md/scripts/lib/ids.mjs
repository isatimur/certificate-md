import { createHash } from 'node:crypto';

const clean = (v) => String(v ?? '').normalize('NFC').trim();

/**
 * Deterministic check ID: the first 10 hex characters (upper case) of
 * SHA-256 over issuer, event, name and date, joined by newlines. When the
 * recipient has other non-empty fields (a CSV column such as email or track),
 * each one is added as a `key=value` line, sorted by key.
 *
 * The rule that follows: two rows with the same name get the same ID only
 * when every field matches. Change any field and the ID changes. The same
 * inputs always give the same ID, so an organiser can re-render certificates
 * and the verify page at any time.
 *
 * @param {object} cert certificate document (issuer, event, date)
 * @param {string|object} recipient a name, or a recipient object with `name`
 */
export function checkId(cert, recipient) {
  const rec = recipient !== null && typeof recipient === 'object' ? recipient : { name: recipient };
  const parts = [cert.issuer, cert.event, clean(rec.name), cert.date].map((p) => String(p ?? ''));
  const extra = Object.keys(rec)
    .filter((k) => k !== 'name' && clean(rec[k]) !== '')
    .sort()
    .map((k) => `${k}=${clean(rec[k])}`);
  return createHash('sha256').update([...parts, ...extra].join('\n'), 'utf8').digest('hex').slice(0, 10).toUpperCase();
}
