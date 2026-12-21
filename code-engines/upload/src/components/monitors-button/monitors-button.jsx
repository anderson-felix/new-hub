import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';
import styles from './monitors-button.css';

const messages = defineMessages({
    title: {
        defaultMessage: 'Open the board monitoring tools',
        description: 'Title of the button that opens the monitors window',
        id: 'codeHub.monitorsButton.title'
    }
});

const MonitorsButton = ({intl, onClick}) => (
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
            <rect
                x="2"
                y="4"
                width="20"
                height="13"
                rx="2"
            />
            <path d="M8 21h8M12 17v4" />
            <path d="M7 11l2.5-2.5L12 11l3-3.5" />
        </svg>
        <FormattedMessage
            defaultMessage="Monitors"
            description="Button that opens the board monitoring tools"
            id="codeHub.monitorsButton.label"
        />
    </button>
);

MonitorsButton.propTypes = {
    intl: intlShape.isRequired,
    onClick: PropTypes.func.isRequired
};

export default injectIntl(MonitorsButton);
