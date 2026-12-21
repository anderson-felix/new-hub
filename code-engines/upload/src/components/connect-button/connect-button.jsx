import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';
import styles from './connect-button.css';

const messages = defineMessages({
    title: {
        defaultMessage: 'Connect to the chosen board',
        description: 'Title of the button that connects to the currently chosen board',
        id: 'codeHub.connectButton.title'
    },
    disconnectTitle: {
        defaultMessage: 'Disconnect the board',
        description: 'Title of the button when the board is already connected',
        id: 'codeHub.connectButton.disconnectTitle'
    }
});

// Plugue "cheio" quando conectado: o desenho muda junto com a cor, pra
// diferença não depender só do verde (daltonismo, monitor ruim).
const PlugIcon = ({isConnected}) => (
    <svg
        className={styles.icon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M9 2v4" />
        <path d="M15 2v4" />
        <path
            d="M6 10h12v3a6 6 0 0 1-6 6 6 6 0 0 1-6-6z"
            fill={isConnected ? 'currentColor' : 'none'}
        />
        <path d="M12 19v3" />
    </svg>
);

PlugIcon.propTypes = {
    isConnected: PropTypes.bool
};

const ConnectButton = ({intl, isConnected, isConnecting, onClick}) => (
    <button
        className={styles.button}
        data-connected={isConnected}
        disabled={isConnecting}
        title={intl.formatMessage(isConnected ? messages.disconnectTitle : messages.title)}
        onClick={onClick}
    >
        <PlugIcon isConnected={isConnected} />
        {isConnecting && (
            <FormattedMessage
                defaultMessage="Connecting..."
                description="Button label while the serial connection is being opened"
                id="codeHub.connectButton.connecting"
            />
        )}
        {!isConnecting && isConnected && (
            <FormattedMessage
                defaultMessage="Disconnect"
                description="Button that closes the connection to the board"
                id="codeHub.connectButton.disconnect"
            />
        )}
        {!isConnecting && !isConnected && (
            <FormattedMessage
                defaultMessage="Connect"
                description="Button that connects to the currently chosen board"
                id="codeHub.connectButton.label"
            />
        )}
    </button>
);

ConnectButton.propTypes = {
    intl: intlShape.isRequired,
    isConnected: PropTypes.bool,
    isConnecting: PropTypes.bool,
    onClick: PropTypes.func.isRequired
};

export default injectIntl(ConnectButton);
