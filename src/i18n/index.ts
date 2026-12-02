import { ANDROID_TRANSLATIONS, type AndroidStringKey } from './androidStrings';
import { EN_ANDROID_STRINGS } from './enAndroid';
import type { LanguageCode } from './types';
import { EN_WEB_EXTRA, WEB_EXTRA_TRANSLATIONS, type WebExtraKey } from './webExtraStrings';
import { EN_WEB_STRINGS, type WebStringKey } from './webStringsEn';
import { WEB_TRANSLATIONS_EUROPE_SOUTH } from './webStringsEuropeSouth';
import { WEB_TRANSLATIONS_EUROPE_WEST } from './webStringsEuropeWest';
import { WEB_TRANSLATIONS_SE_ASIA } from './webStringsSeAsia';
import { WEB_TRANSLATIONS_ZH_JA_KO } from './webStringsZhJaKo';

export type TranslationKey = AndroidStringKey | WebStringKey | WebExtraKey;
export type TranslationVars =
  | Record<string, string | number>
  | Array<string | number>;

const EN_BUNDLE: Record<TranslationKey, string> = {
  ...EN_ANDROID_STRINGS,
  ...EN_WEB_STRINGS,
  ...EN_WEB_EXTRA,
};

function mergeLocale(
  lang: Exclude<LanguageCode, 'en'>,
  webPack: Record<WebStringKey, string>
): Record<TranslationKey, string> {
  return {
    ...EN_BUNDLE,
    ...ANDROID_TRANSLATIONS[lang],
    ...webPack,
    ...WEB_EXTRA_TRANSLATIONS[lang],
  };
}

export const TRANSLATIONS: Record<LanguageCode, Record<TranslationKey, string>> = {
  en: EN_BUNDLE,
  'zh-Hant': mergeLocale('zh-Hant', WEB_TRANSLATIONS_ZH_JA_KO['zh-Hant']),
  'zh-Hans': mergeLocale('zh-Hans', WEB_TRANSLATIONS_ZH_JA_KO['zh-Hans']),
  ja: mergeLocale('ja', WEB_TRANSLATIONS_ZH_JA_KO.ja),
  ko: mergeLocale('ko', WEB_TRANSLATIONS_ZH_JA_KO.ko),
  es: mergeLocale('es', WEB_TRANSLATIONS_EUROPE_WEST.es),
  de: mergeLocale('de', WEB_TRANSLATIONS_EUROPE_WEST.de),
  fr: mergeLocale('fr', WEB_TRANSLATIONS_EUROPE_WEST.fr),
  pt: mergeLocale('pt', WEB_TRANSLATIONS_EUROPE_SOUTH.pt),
  it: mergeLocale('it', WEB_TRANSLATIONS_EUROPE_SOUTH.it),
  vi: mergeLocale('vi', WEB_TRANSLATIONS_SE_ASIA.vi),
  th: mergeLocale('th', WEB_TRANSLATIONS_SE_ASIA.th),
  id: mergeLocale('id', WEB_TRANSLATIONS_SE_ASIA.id),
};

export function translate(
  lang: LanguageCode,
  key: TranslationKey,
  vars?: TranslationVars
): string {
  const dict = TRANSLATIONS[lang] || EN_BUNDLE;
  let template = dict[key] ?? EN_BUNDLE[key] ?? String(key);

  if (Array.isArray(vars)) {
    template = template.replace(/%(\d+)\$[sd]/g, (match, indexStr) => {
      const idx = Number(indexStr) - 1;
      const val = vars[idx];
      return val !== undefined && val !== null ? String(val) : match;
    });
  } else if (vars) {
    template = template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => {
      const val = vars[name];
      return val !== undefined && val !== null ? String(val) : match;
    });
  }

  return template.replace(/%%/g, '%');
}

export * from './types';
