import {defineMessages, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';
import styles from './cpp-preview-button.css';

const messages = defineMessages({
    title: {
        defaultMessage: 'View generated C++ code',
        description: 'Title of the floating button that opens the C++ code preview',
        id: 'codeHub.cppPreviewButton.title'
    }
});

const CppPreviewButton = ({intl, onClick}) => (
    <button
        className={styles.button}
        title={intl.formatMessage(messages.title)}
        onClick={onClick}
    >
        <svg
            className={styles.icon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <polyline points="9 18 3 12 9 6" />
            <polyline points="15 6 21 12 15 18" />
        </svg>
    </button>
);

CppPreviewButton.propTypes = {
    intl: intlShape.isRequired,
    onClick: PropTypes.func.isRequired
};

export default injectIntl(CppPreviewButton);
