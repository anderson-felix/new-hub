import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import React, {useCallback, useState} from 'react';

import MonitorShell from './monitor-shell.jsx';
import StartStopButton from './start-stop-button.jsx';
import {useBoardConnection, useSerialLine, parseSerialNumber} from '../../lib/use-serial-line';
import styles from './board-monitors.css';

// Faixa do conversor analógico do Arduino (10 bits). No ESP32 a leitura
// também chega em 0-1023 quando o código usa a mesma escala; um valor maior
// é preso no topo em vez de estourar a barra.
const ANALOG_MAX = 1023;

const messages = defineMessages({
    title: {
        defaultMessage: 'Light monitor',
        description: 'Title of the light (LDR) monitor window',
        id: 'codeHub.monitors.light.title'
    }
});

const SunIcon = ({style}) => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={style}
    >
        <circle
            cx="12"
            cy="12"
            r="4"
        />
        {/* eslint-disable-next-line max-len */}
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
);

SunIcon.propTypes = {
    style: PropTypes.object
};

const LuminosityMonitor = ({intl, onBack, onClose}) => {
    const isConnected = useBoardConnection();
    const [isListening, setIsListening] = useState(false);
    const lastLine = useSerialLine(isListening);
    const value = parseSerialNumber(lastLine, 0, ANALOG_MAX);

    const handleToggle = useCallback(() => setIsListening(listening => !listening), []);

    const percent = Math.round((value / ANALOG_MAX) * 100);
    // O fundo acompanha a luz que o sensor está vendo: escuro no 0, branco no
    // máximo. Nunca preto puro (20) pra não virar um buraco na tela.
    const background = 20 + Math.round((value / ANALOG_MAX) * 235);

    return (
        <MonitorShell
            accent="light"
            icon={<SunIcon />}
            title={intl.formatMessage(messages.title)}
            subtitle={
                <FormattedMessage
                    defaultMessage="Ambient light intensity"
                    description="Subtitle of the light monitor"
                    id="codeHub.monitors.light.subtitle"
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
                <div
                    className={styles.lightStage}
                    style={{backgroundColor: `rgb(${background}, ${background}, ${background})`}}
                >
                    <div className={styles.sun}>
                        {/* Halo: cresce e clareia junto com a luz medida. */}
                        <div
                            className={styles.sunGlow}
                            style={{
                                opacity: 0.2 + ((percent / 100) * 0.8),
                                transform: `scale(${1 + (value / ANALOG_MAX)})`
                            }}
                        />
                        <SunIcon
                            style={{
                                color: background > 200 ? '#ffc107' : '#ffda6a',
                                filter: `drop-shadow(0 0 ${value / 30}px rgba(255, 193, 7, 0.8))`,
                                transform: `scale(${0.9 + (value / (ANALOG_MAX * 2))})`
                            }}
                        />
                    </div>
                    <span
                        className={styles.bigValue}
                        data-dark={background > 140}
                    >
                        {`${percent}%`}
                    </span>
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

LuminosityMonitor.propTypes = {
    intl: intlShape.isRequired,
    onBack: PropTypes.func,
    onClose: PropTypes.func.isRequired
};

export default injectIntl(LuminosityMonitor);
