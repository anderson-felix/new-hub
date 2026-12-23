import { enUS, ptBR } from 'date-fns/locale';
import en from './en';

export type Language = 'pt' | 'en';

const STORAGE_KEY = 'picode.language';
// Read by the packaged Code editor (code-engines/shared/src/lib/detect-locale.js).
const ENGINE_STORAGE_KEY = 'tw:language';

const readLanguage = (): Language => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'pt';
  } catch {
    return 'pt';
  }
};

// The language is fixed for the lifetime of the page. Changing it reloads the app, so
// labels declared outside React components are translated as well.
export const language: Language = readLanguage();

// The choice made in the header also applies to the Code editor.
try {
  if (localStorage.getItem(STORAGE_KEY)) localStorage.setItem(ENGINE_STORAGE_KEY, language === 'en' ? 'en' : 'pt-br');
} catch {
  // Without storage, the editor uses its default language.
}

if (typeof document !== 'undefined') {
  document.documentElement.lang = language === 'en' ? 'en' : 'pt-BR';
}

export const setLanguage = (next: Language) => {
  if (next === language) return;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    return;
  }
  window.location.reload();
};

/**
 * Translates an interface text. The Portuguese text is the key, and a text without a
 * translation is returned unchanged. `{0}`, `{1}`... are replaced by the extra arguments.
 *
 * Use it only for display. Values sent to the API or compared in code stay in Portuguese.
 */
export const t = (text: string, ...args: unknown[]): string => {
  const translated = language === 'en' ? en[text] ?? text : text;
  if (args.length === 0) return translated;
  return translated.replace(/\{(\d+)\}/g, (match, index) => (index in args ? String(args[Number(index)]) : match));
};

/** Locale for `Intl` and `toLocale*String`. */
export const locale = language === 'en' ? 'en-US' : 'pt-BR';

/** Locale for date-fns and the calendar component. */
export const dateFnsLocale = language === 'en' ? enUS : ptBR;
