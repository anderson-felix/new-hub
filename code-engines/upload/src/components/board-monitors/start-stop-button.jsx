import {FormattedMessage} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';

import styles from './board-monitors.css';

/**
 * Rodapé comum dos monitores de sensor: começa/para a leitura, e fica
 * desabilitado enquanto não houver placa conectada.
 * @param {object} props - ver StartStopButton.propTypes.
 * @returns {React.Element} o botão.
 */
const StartStopButton = ({isConnected, isListening, onToggle}) => (
    <button
        className={styles.primaryButton}
        data-stop={isListening}
        disabled={!isConnected}
        onClick={onToggle}
    >
        {isListening ? (
            <FormattedMessage
                defaultMessage="Stop"
                description="Button that stops reading the serial port"
                id="codeHub.monitors.stop"
            />
        ) : (
            <FormattedMessage
                defaultMessage="Start"
                description="Button that starts reading the serial port"
                id="codeHub.monitors.start"
            />
        )}
    </button>
);

StartStopButton.propTypes = {
    isConnected: PropTypes.bool,
    isListening: PropTypes.bool,
    onToggle: PropTypes.func.isRequired
};

export default StartStopButton;
