import { createHash } from 'node:crypto';

/**
 * Deterministic check ID: the first 10 hex characters (upper case) of
 * SHA-256 over issuer, event, name and date, joined by newlines.
 * The same inputs always give the same ID, so an organiser can re-render
 * certificates and the verify page at any time.
 */
export function checkId(cert, name) {
  const parts = [cert.issuer, cert.event, String(name ?? '').normalize('NFC').trim(), cert.date];
  return createHash('sha256').update(parts.map((p) => String(p ?? '')).join('\n'), 'utf8').digest('hex').slice(0, 10).toUpperCase();
}
