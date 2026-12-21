import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import React, {useCallback, useState} from 'react';

import MonitorShell from './monitor-shell.jsx';
import StartStopButton from './start-stop-button.jsx';
import {useBoardConnection, useSerialLine, parseSerialNumber} from '../../lib/use-serial-line';
import styles from './board-monitors.css';

// Sensor de umidade de solo é INVERTIDO: seco lê perto do máximo, encharcado
// perto do mínimo. Os limites vêm da calibração usada no hub-web (4 = dentro
// d'água, 980 = ao ar livre).
const WET_VALUE = 4;
const DRY_VALUE = 980;

const messages = defineMessages({
    title: {
        defaultMessage: 'Humidity monitor',
        description: 'Title of the soil humidity monitor window',
        id: 'codeHub.monitors.humidity.title'
    }
});

const DropIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M12 2.7c3.2 3.6 6 7 6 10.3a6 6 0 0 1-12 0c0-3.3 2.8-6.7 6-10.3z" />
    </svg>
);

const HumidityMonitor = ({intl, onBack, onClose}) => {
    const isConnected = useBoardConnection();
    const [isListening, setIsListening] = useState(false);
    const lastLine = useSerialLine(isListening);
    const value = parseSerialNumber(lastLine, WET_VALUE, DRY_VALUE);

    const handleToggle = useCallback(() => setIsListening(listening => !listening), []);

    const percent = Math.round(((DRY_VALUE - value) / (DRY_VALUE - WET_VALUE)) * 100);

    return (
        <MonitorShell
            accent="humidity"
            icon={<DropIcon />}
            title={intl.formatMessage(messages.title)}
            subtitle={
                <FormattedMessage
                    defaultMessage="Water and soil moisture level"
                    description="Subtitle of the humidity monitor"
                    id="codeHub.monitors.humidity.subtitle"
                />
            }
            onBack={onBack}
            onClose={onClose}
            footer={
                <StartStopButton
                    isConnected={isConnected}
                    isListening={isListening}
                    onToggle={handleToggle}
                />
            }
        >
            <div className={styles.body}>
                {!isConnected && (
                    <p className={styles.warning}>
                        <FormattedMessage
                            defaultMessage="Connect the board first to see what it is sending."
                            description="Warning shown in the monitors when no board is connected"
                            id="codeHub.monitors.needsConnection"
                        />
                    </p>
                )}
                <div className={styles.humidityStage}>
                    <div className={styles.tank}>
                        {/* A "água" é um círculo enorme girando: a borda
                            arredondada passando pela janela do tanque é o que
                            faz cara de onda. */}
                        <div
                            className={styles.wave}
                            style={{top: `${100 - (percent * 1.1)}%`}}
                        />
                        <span
                            className={styles.tankValue}
                            data-over-water={percent > 50}
                        >
                            {percent}
                            <small>{'%'}</small>
                        </span>
                    </div>
                    <span className={styles.rawValue}>
                        <FormattedMessage
                            defaultMessage="Analog reading: {value}"
                            description="Raw analog value shown under the percentage in the sensor monitors"
                            id="codeHub.monitors.rawValue"
                            values={{value}}
                        />
                    </span>
                </div>
            </div>
        </MonitorShell>
    );
};

HumidityMonitor.propTypes = {
    intl: intlShape.isRequired,
    onBack: PropTypes.func,
    onClose: PropTypes.func.isRequired
};

export default injectIntl(HumidityMonitor);
