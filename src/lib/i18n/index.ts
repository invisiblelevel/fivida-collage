import en, { type Dict } from './locales/en.js';
import ru from './locales/ru.js';
import zh from './locales/zh.js';

export type Locale = 'ru' | 'en' | 'zh';

const dictionaries: Record<Locale, Dict> = { ru, en, zh };

const STORAGE_KEY = 'fivida.locale';

export function getInitialLocale(): Locale {
  if (typeof localStorage === 'undefined') return 'ru';
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'ru' || saved === 'en' || saved === 'zh') return saved;
  return 'ru';
}

export function mapSystemLocale(sysLocale: string | null | undefined): Locale {
  if (!sysLocale) return 'ru';
  const l = sysLocale.toLowerCase();
  if (l.startsWith('zh')) return 'zh';
  if (l.startsWith('ru') || l.startsWith('uk') || l.startsWith('be')) return 'ru';
  return 'en';
}

export function saveLocale(l: Locale) {
  if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, l);
}

/**
 * Translation by dot key. Optional `n` enables `_one` / `_many` plural keys.
 */
export function t(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>,
  n?: number,
): string {
  const dict = dictionaries[locale] ?? dictionaries.ru;
  const fallback = dictionaries.ru;

  let resolvedKey = key;
  if (typeof n === 'number') {
    const suffix = n === 1 ? '_one' : '_many';
    if (resolveKey(dict, key + suffix) !== undefined || resolveKey(fallback, key + suffix) !== undefined) {
      resolvedKey = key + suffix;
    }
  }

  let str = resolveKey(dict, resolvedKey) ?? resolveKey(fallback, resolvedKey) ?? resolvedKey;

  if (params) {
    for (const [k, v] of Object.entries(params)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  if (typeof n === 'number') str = str.replace(/\{n\}/g, String(n));
  return str;
}

function resolveKey(obj: unknown, key: string): string | undefined {
  const parts = key.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === 'string' ? cur : undefined;
}

export const localeLabels: Record<Locale, string> = {
  ru: 'RU',
  en: 'EN',
  zh: '中',
};

export const localeNames: Record<Locale, string> = {
  ru: 'Русский',
  en: 'English',
  zh: '中文',
};

export type { Dict };
