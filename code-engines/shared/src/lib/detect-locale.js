/**
 * @fileoverview
 * Utility function to detect locale from the browser setting or paramenter on the URL.
 */

import queryString from 'query-string';

// tw: read language from localStorage
export const LANGUAGE_KEY = 'tw:language';

/**
 * Idiomas exibidos no seletor do editor (os demais de `@turbowarp/scratch-l10n`
 * ficam em standby). Para liberar outro idioma no menu, basta descomentar ou
 * adicionar o código dele nesta lista — ou definir `ENABLED_LOCALES = null`
 * para liberar todos os idiomas do pacote.
 */
export const ENABLED_LOCALES = [
    'en',
    'pt-br'
    // Idiomas em standby (descomente para ativar):
    // 'es',
    // 'es-419',
    // 'pt',
    // 'fr',
    // 'de',
    // 'it',
    // 'ja',
    // 'ko',
    // 'zh-cn',
    // 'zh-tw'
];

/**
 * look for language setting in the browser. Check against supported locales.
 * If there's a parameter in the URL, override the browser setting
 * @param {Array.string} supportedLocales An array of supported locale codes.
 * @return {string} the preferred locale
 */
const detectLocale = supportedLocales => {
    const activeLocales = Array.isArray(ENABLED_LOCALES) ?
        supportedLocales.filter(l => ENABLED_LOCALES.includes(l)) :
        supportedLocales;

    // tw: read language from localStorage
    try {
        const storedLanguage = localStorage.getItem(LANGUAGE_KEY);
        if (storedLanguage && activeLocales.includes(storedLanguage)) {
            return storedLanguage;
        }
    } catch (e) { /* ignore */ }

    const locale = 'pt-br'; // default

    const queryParams = queryString.parse(location.search);
    // Flatten potential arrays and remove falsy values
    const potentialLocales = [].concat(queryParams.locale, queryParams.lang).filter(l => l);
    if (!potentialLocales.length) {
        return locale;
    }

    const urlLocale = potentialLocales[0].toLowerCase();
    if (activeLocales.includes(urlLocale)) {
        return urlLocale;
    }

    return locale;
};

export {
    detectLocale
};
