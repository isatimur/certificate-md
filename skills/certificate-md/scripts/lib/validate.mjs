// Zero-dependency validator. It mirrors schema/certificate.schema.json and adds
// checks a JSON Schema cannot express: placeholders with no value, duplicate IDs.

import { placeholders, safeUrl } from './text.mjs';
import { checkId } from './ids.mjs';

export const THEMES = ['engraved', 'minimal', 'terminal', 'kids', 'diploma'];
export const PAPERS = ['a4', 'letter'];
export const BUILTIN_FIELDS = ['name', 'email', 'title', 'issuer', 'event', 'date', 'hours', 'credits', 'id'];
const TEMPLATE_FIELDS = ['title', 'intro', 'description', 'event'];

const TOP_KEYS = new Set([
  '$schema', 'title', 'issuer', 'event', 'date', 'date_label', 'locale', 'hours', 'credits',
  'credits_label', 'intro', 'description', 'signatures', 'logo', 'seal', 'verify_url', 'theme',
  'paper', 'recipients',
]);
const MAX = { title: 80, issuer: 120, event: 140, date_label: 80, credits_label: 40, intro: 80, description: 260 };

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Validate a certificate document.
 * @param {object} doc parsed certificate JSON
 * @param {{recipients?: object[]}} [opts] recipients from a CSV replace doc.recipients
 * @returns {{errors: string[], warnings: string[], recipients: object[]}}
 */
export function validateCertificate(doc, opts = {}) {
  const errors = [];
  const warnings = [];
  if (!isObj(doc)) return { errors: ['The certificate must be a JSON object.'], warnings, recipients: [] };

  for (const key of Object.keys(doc)) {
    if (!TOP_KEYS.has(key)) errors.push(`Unknown field "${key}". Check the spelling in references/schema.md.`);
  }
  for (const key of ['title', 'issuer', 'event', 'date']) {
    if (typeof doc[key] !== 'string' || doc[key].trim() === '') errors.push(`"${key}" is required and must be a non-empty string.`);
  }
  for (const [key, max] of Object.entries(MAX)) {
    if (doc[key] === undefined) continue;
    if (typeof doc[key] !== 'string') errors.push(`"${key}" must be a string.`);
    else if (doc[key].length > max) errors.push(`"${key}" is ${doc[key].length} characters; the limit is ${max} so it fits the page.`);
  }
  if (typeof doc.date === 'string' && doc.date) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(doc.date);
    const d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (!m || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) errors.push(`"date" must be a real date as YYYY-MM-DD (got "${doc.date}").`);
  }
  if (doc.locale !== undefined) {
    try {
      new Intl.DateTimeFormat(doc.locale);
    } catch {
      errors.push(`"locale" "${doc.locale}" is not a valid locale tag.`);
    }
  }
  for (const key of ['hours', 'credits']) {
    if (doc[key] !== undefined && !(typeof doc[key] === 'number' && doc[key] > 0)) errors.push(`"${key}" must be a number above 0.`);
  }

  if (doc.signatures !== undefined) {
    if (!Array.isArray(doc.signatures) || doc.signatures.length < 1 || doc.signatures.length > 2) {
      errors.push('"signatures" must be a list of 1 or 2 signatures.');
    } else {
      doc.signatures.forEach((s, i) => {
        const at = `signatures[${i}]`;
        if (!isObj(s)) return errors.push(`${at} must be an object with "name" and "role".`);
        for (const k of Object.keys(s)) if (!['name', 'role', 'image'].includes(k)) errors.push(`${at} has unknown field "${k}".`);
        if (typeof s.name !== 'string' || !s.name.trim()) errors.push(`${at}.name is required.`);
        else if (s.name.length > 60) errors.push(`${at}.name is longer than 60 characters.`);
        if (s.role !== undefined && (typeof s.role !== 'string' || s.role.length > 60)) errors.push(`${at}.role must be a string up to 60 characters.`);
        if (s.image !== undefined && !safeUrl(s.image)) errors.push(`${at}.image must be an https URL, a data:image URI or a relative path.`);
      });
    }
  }
  if (doc.logo !== undefined && !safeUrl(doc.logo)) errors.push('"logo" must be an https URL, a data:image URI or a relative path.');
  if (doc.seal !== undefined && typeof doc.seal !== 'boolean') {
    if (!isObj(doc.seal)) errors.push('"seal" must be true, false or an object with "text".');
    else {
      for (const k of Object.keys(doc.seal)) if (!['text', 'center'].includes(k)) errors.push(`seal has unknown field "${k}".`);
      if (doc.seal.text !== undefined && (typeof doc.seal.text !== 'string' || doc.seal.text.length > 48)) errors.push('seal.text must be a string up to 48 characters.');
      if (doc.seal.center !== undefined && (typeof doc.seal.center !== 'string' || [...doc.seal.center].length > 4)) errors.push('seal.center must be up to 4 characters.');
    }
  }
  if (doc.verify_url !== undefined && !(typeof doc.verify_url === 'string' && /^https?:\/\/\S+$/i.test(doc.verify_url))) {
    errors.push('"verify_url" must start with https:// or http://.');
  }
  if (doc.theme !== undefined && !THEMES.includes(doc.theme)) errors.push(`"theme" must be one of: ${THEMES.join(', ')}.`);
  if (doc.paper !== undefined && !PAPERS.includes(doc.paper)) errors.push(`"paper" must be "a4" or "letter".`);

  // Recipients: CSV wins over the inline list.
  let recipients = opts.recipients;
  if (recipients === undefined) {
    if (doc.recipients !== undefined && !Array.isArray(doc.recipients)) {
      errors.push('"recipients" must be a list of objects with a "name".');
      recipients = [];
    } else recipients = doc.recipients ?? [];
  }
  if (recipients.length === 0) errors.push('No recipients. Add a "recipients" list or pass --csv names.csv.');

  const used = new Set(TEMPLATE_FIELDS.flatMap((k) => placeholders(doc[k])));
  const seen = new Map();
  recipients.forEach((r, i) => {
    const at = `recipient ${i + 1}`;
    if (!isObj(r)) return errors.push(`${at} must be an object with a "name".`);
    if (typeof r.name !== 'string' || !r.name.trim()) return errors.push(`${at} has no name.`);
    const label = `${at} (${r.name.trim()})`;
    if (r.name.length > 120) errors.push(`${label}: the name is longer than 120 characters.`);
    for (const [k, v] of Object.entries(r)) {
      if (v !== null && typeof v === 'object') errors.push(`${label}: field "${k}" must be text or a number.`);
    }
    for (const field of used) {
      if (['title', 'issuer', 'event', 'date', 'id', 'name'].includes(field)) continue;
      if (field === 'hours' || field === 'credits') {
        if (doc[field] === undefined && (r[field] === undefined || r[field] === '')) errors.push(`${label}: {{${field}}} has no value. Set "${field}" on the certificate or the recipient.`);
        continue;
      }
      if (r[field] === undefined || String(r[field]).trim() === '') errors.push(`${label}: {{${field}}} has no value.`);
    }
    if (typeof doc.issuer === 'string' && typeof doc.event === 'string' && typeof doc.date === 'string') {
      const id = checkId(doc, r);
      if (seen.has(id)) warnings.push(`${label} matches recipient ${seen.get(id)} in every field, so both get the same check ID. If they are two people, add a column that tells them apart (for example email) or a middle initial.`);
      else seen.set(id, i + 1);
    }
  });

  if (!doc.signatures) warnings.push('No signatures. Add one or two people who really sign for the issuer.');
  return { errors, warnings, recipients };
}
