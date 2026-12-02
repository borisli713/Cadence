export type LanguageCode =
  | 'en'
  | 'zh-Hant'
  | 'zh-Hans'
  | 'ja'
  | 'ko'
  | 'es'
  | 'de'
  | 'fr'
  | 'pt'
  | 'it'
  | 'vi'
  | 'th'
  | 'id';

export type LanguagePreference = 'system' | LanguageCode;

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  bcp47: string;
  htmlLang: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeName: 'English', bcp47: 'en-US', htmlLang: 'en' },
  { code: 'zh-Hant', nativeName: '繁體中文', bcp47: 'zh-TW', htmlLang: 'zh-Hant' },
  { code: 'zh-Hans', nativeName: '简体中文', bcp47: 'zh-CN', htmlLang: 'zh-Hans' },
  { code: 'ja', nativeName: '日本語', bcp47: 'ja-JP', htmlLang: 'ja' },
  { code: 'ko', nativeName: '한국어', bcp47: 'ko-KR', htmlLang: 'ko' },
  { code: 'es', nativeName: 'Español', bcp47: 'es-ES', htmlLang: 'es' },
  { code: 'de', nativeName: 'Deutsch', bcp47: 'de-DE', htmlLang: 'de' },
  { code: 'fr', nativeName: 'Français', bcp47: 'fr-FR', htmlLang: 'fr' },
  { code: 'pt', nativeName: 'Português', bcp47: 'pt-BR', htmlLang: 'pt' },
  { code: 'it', nativeName: 'Italiano', bcp47: 'it-IT', htmlLang: 'it' },
  { code: 'vi', nativeName: 'Tiếng Việt', bcp47: 'vi-VN', htmlLang: 'vi' },
  { code: 'th', nativeName: 'ภาษาไทย', bcp47: 'th-TH', htmlLang: 'th' },
  { code: 'id', nativeName: 'Bahasa Indonesia', bcp47: 'id-ID', htmlLang: 'id' },
];

export const LANGUAGE_STORAGE_KEY = 'cadence_language';

const SUPPORTED_SET = new Set<string>(LANGUAGE_OPTIONS.map((o) => o.code));

export function isLanguagePreference(value: unknown): value is LanguagePreference {
  return value === 'system' || (typeof value === 'string' && SUPPORTED_SET.has(value));
}

export function mapBrowserTagToLanguage(tag: string): LanguageCode | null {
  const normalized = tag.trim().toLowerCase().replace(/_/g, '-');
  if (!normalized) return null;

  if (
    normalized.startsWith('zh-hant') ||
    normalized.startsWith('zh-tw') ||
    normalized.startsWith('zh-hk') ||
    normalized.startsWith('zh-mo')
  ) {
    return 'zh-Hant';
  }
  if (
    normalized.startsWith('zh-hans') ||
    normalized.startsWith('zh-cn') ||
    normalized.startsWith('zh-sg') ||
    normalized === 'zh'
  ) {
    return 'zh-Hans';
  }
  if (normalized.startsWith('ja')) return 'ja';
  if (normalized.startsWith('ko')) return 'ko';
  if (normalized.startsWith('es')) return 'es';
  if (normalized.startsWith('de')) return 'de';
  if (normalized.startsWith('fr')) return 'fr';
  if (normalized.startsWith('pt')) return 'pt';
  if (normalized.startsWith('it')) return 'it';
  if (normalized.startsWith('vi')) return 'vi';
  if (normalized.startsWith('th')) return 'th';
  if (normalized.startsWith('id') || normalized.startsWith('in')) return 'id';
  if (normalized.startsWith('en')) return 'en';

  return null;
}

export function resolveSystemLanguage(): LanguageCode {
  if (typeof navigator === 'undefined') return 'en';
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || 'en'];

  for (const tag of candidates) {
    const mapped = mapBrowserTagToLanguage(tag);
    if (mapped) return mapped;
  }
  return 'en';
}

export function resolveEffectiveLanguage(pref: LanguagePreference): LanguageCode {
  return pref === 'system' ? resolveSystemLanguage() : pref;
}

export function getLanguageMeta(code: LanguageCode): LanguageOption {
  return LANGUAGE_OPTIONS.find((o) => o.code === code) || LANGUAGE_OPTIONS[0];
}
