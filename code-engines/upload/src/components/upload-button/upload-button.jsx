import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';
import styles from './upload-button.css';

const messages = defineMessages({
    title: {
        defaultMessage: 'Compile and upload code to the board',
        description: 'Title of the button that compiles and uploads code to the board',
        id: 'codeHub.uploadButton.title'
    }
});

const UploadIcon = () => (
    <svg
        className={styles.icon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M12 19V5" />
        <path d="M5 12l7-7 7 7" />
        <path d="M5 19h14" />
    </svg>
);

const UploadButton = ({disabled, intl, onClick}) => (
    <button
        className={styles.button}
        disabled={disabled}
        title={intl.formatMessage(messages.title)}
        onClick={onClick}
    >
        <UploadIcon />
        <FormattedMessage
            defaultMessage="Upload"
            description="Button that compiles and flashes the code to the board"
            id="codeHub.cppPreviewModal.upload"
        />
    </button>
);

UploadButton.propTypes = {
    disabled: PropTypes.bool,
    intl: intlShape.isRequired,
    onClick: PropTypes.func.isRequired
};

export default injectIntl(UploadButton);
