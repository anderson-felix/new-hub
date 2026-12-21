import PropTypes from 'prop-types';
import React from 'react';

import locales from '@turbowarp/scratch-l10n';
import {ENABLED_LOCALES} from '../../lib/detect-locale.js';
import styles from './language-selector.css';

// supported languages to exclude from the menu, but allow as a URL option
const ignore = [];

const getVisibleLocales = () => {
    const baseLocales = Array.isArray(ENABLED_LOCALES) ?
        ENABLED_LOCALES.filter(locale => Object.prototype.hasOwnProperty.call(locales, locale)) :
        Object.keys(locales);
    return baseLocales.filter(l => !ignore.includes(l));
};

const LanguageSelector = ({currentLocale, label, onChange}) => (
    <select
        aria-label={label}
        className={styles.languageSelect}
        value={currentLocale}
        onChange={onChange}
    >
        {
            getVisibleLocales()
                .map(locale => (
                    <option
                        key={locale}
                        value={locale}
                    >
                        {locales[locale].name}
                    </option>
                ))
        }
    </select>
);

LanguageSelector.propTypes = {
    currentLocale: PropTypes.string,
    label: PropTypes.string,
    onChange: PropTypes.func
};

export default LanguageSelector;
