// Bilingual (Bangla / English) text handling.
import { safeStorage, toBnDigits } from './util.js';

const store = safeStorage();
let lang = store.get('ctb.lang', 'bn');
if (lang !== 'bn' && lang !== 'en') lang = 'bn';
const listeners = new Set();

export const getLang = () => lang;

export function setLang(l) {
  if (l === lang) return;
  lang = l;
  store.set('ctb.lang', l);
  document.documentElement.lang = l === 'bn' ? 'bn' : 'en';
  document.body.classList.toggle('lang-en', l === 'en');
  document.body.classList.toggle('lang-bn', l === 'bn');
  listeners.forEach((fn) => fn(l));
}

export function onLang(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Resolve a {bn, en} object (or plain string) to the active language. */
export function t(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  return v[lang] ?? v.en ?? v.bn ?? '';
}

export function num(n) {
  return lang === 'bn' ? toBnDigits(n) : String(n);
}

/** Human readable year, e.g. "খ্রিস্টপূর্ব ৪৫০" / "450 BCE". */
export function formatYear(y, { approx = false } = {}) {
  const r = Math.round(y);
  if (lang === 'bn') {
    const a = approx ? 'আনু. ' : '';
    if (r < 0) return `${a}খ্রিস্টপূর্ব ${toBnDigits(-r)}`;
    return `${a}${toBnDigits(r)} খ্রিস্টাব্দ`;
  }
  const a = approx ? 'c. ' : '';
  if (r < 0) return `${a}${-r} BCE`;
  return `${a}${r} CE`;
}

/** Compact year for the big counter: number + era suffix separately. */
export function yearParts(y) {
  const r = Math.round(y);
  if (lang === 'bn') {
    return r < 0
      ? { value: toBnDigits(-r), suffix: 'খ্রিস্টপূর্ব' }
      : { value: toBnDigits(r), suffix: 'খ্রিস্টাব্দ' };
  }
  return r < 0 ? { value: String(-r), suffix: 'BCE' } : { value: String(r), suffix: 'CE' };
}

/** Fill every [data-i18n] element from a dictionary. */
export function applyDict(root, dict) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = t(dict[key]);
  });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (dict[key]) {
      el.setAttribute('title', t(dict[key]));
      el.setAttribute('aria-label', t(dict[key]));
    }
  });
}

document.documentElement.lang = lang;
document.addEventListener('DOMContentLoaded', () => {
  document.body.classList.add(lang === 'en' ? 'lang-en' : 'lang-bn');
});
