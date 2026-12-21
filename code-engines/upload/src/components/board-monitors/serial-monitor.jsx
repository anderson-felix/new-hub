import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import React, {useCallback, useEffect, useRef, useState} from 'react';

import MonitorShell from './monitor-shell.jsx';
import {useBoardConnection, useSerialBuffer} from '../../lib/use-serial-line';
import {changeBaudRate, getBaudRate, writeToBoard} from '../../lib/board-connection';
import log from '../../lib/log';
import styles from './board-monitors.css';

// Terminal com histórico infinito come memória e trava o navegador numa placa
// tagarela; o começo é cortado fora. (O ritmo de atualização da tela é
// resolvido em lib/use-serial-line.js, que junta o que chega antes de
// mandar pro React.)
const MAX_OUTPUT_CHARS = 20000;

const BAUD_RATES = [9600, 19200, 38400, 57600, 115200];

const messages = defineMessages({
    title: {
        defaultMessage: 'Serial monitor',
        description: 'Title of the serial monitor window',
        id: 'codeHub.monitors.serial.title'
    },
    placeholder: {
        defaultMessage: 'Message...',
        description: 'Placeholder of the field that sends text to the board',
        id: 'codeHub.monitors.serial.placeholder'
    }
});

const TerminalIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <polyline points="4 17 10 11 4 5" />
        <line
            x1="12"
            y1="19"
            x2="20"
            y2="19"
        />
    </svg>
);

const SerialMonitor = ({intl, onBack, onClose}) => {
    const isConnected = useBoardConnection();
    const [isListening, setIsListening] = useState(false);
    const {text: output, append: appendOutput, clear: clearOutput} = useSerialBuffer(
        isListening, MAX_OUTPUT_CHARS
    );
    const [inputValue, setInputValue] = useState('');
    const [isAutoScroll, setIsAutoScroll] = useState(true);
    // Baud de leitura: começa no que a porta já está usando (o da placa
    // escolhida - ver lib/boards.js), que é o caso certo na maioria das vezes.
    const [baudRate, setBaudRate] = useState(() => getBaudRate() || 9600);
    const outputRef = useRef(null);
    const originalBaudRef = useRef(getBaudRate());

    useEffect(() => {
        if (isAutoScroll && outputRef.current) {
            outputRef.current.scrollTop = outputRef.current.scrollHeight;
        }
    }, [output, isAutoScroll]);

    // Ao sair, a porta volta pro baud da placa - senão o próximo upload (que
    // conta com o baud padrão) falharia por causa de uma escolha feita aqui.
    useEffect(() => () => {
        const original = originalBaudRef.current;
        if (original) changeBaudRate(original).catch(e => log.warn(e));
    }, []);

    const handleChangeBaudRate = useCallback(event => {
        const newRate = Number(event.target.value);
        setBaudRate(newRate);
        changeBaudRate(newRate).catch(e => log.error(e));
    }, []);

    const handleToggleListening = useCallback(() => {
        setIsListening(listening => !listening);
    }, []);

    const handleChangeInput = useCallback(event => setInputValue(event.target.value), []);

    const handleToggleAutoScroll = useCallback(
        event => setIsAutoScroll(event.target.checked), []
    );

    const handleSend = useCallback(event => {
        event.preventDefault();
        if (!inputValue) return;
        writeToBoard(`${inputValue}\n`).then(
            () => {
                // Eco local do que foi enviado: sem isto a pessoa não vê nada
                // acontecer quando a placa não responde nada de volta.
                appendOutput(`> ${inputValue}\n`);
                setInputValue('');
            },
            error => {
                log.error(error);
                appendOutput(`\n[${error.message}]\n`);
            }
        );
    }, [inputValue, appendOutput]);

    return (
        <MonitorShell
            accent="serial"
            isWide
            icon={<TerminalIcon />}
            title={intl.formatMessage(messages.title)}
            subtitle={
                <FormattedMessage
                    defaultMessage="Direct conversation with the board"
                    description="Subtitle of the serial monitor"
                    id="codeHub.monitors.serial.subtitle"
                />
            }
            onBack={onBack}
            onClose={onClose}
            headerExtra={
                <select
                    className={styles.baudSelect}
                    value={baudRate}
                    disabled={!isConnected}
                    onChange={handleChangeBaudRate}
                >
                    {BAUD_RATES.map(rate => (
                        <option
                            key={rate}
                            value={rate}
                        >
                            {`${rate} baud`}
                        </option>
                    ))}
                </select>
            }
            footer={
                <React.Fragment>
                    <label className={styles.checkbox}>
                        <input
                            type="checkbox"
                            checked={isAutoScroll}
                            onChange={handleToggleAutoScroll}
                        />
                        <FormattedMessage
                            defaultMessage="Auto-scroll"
                            description="Checkbox that keeps the serial monitor scrolled to the newest line"
                            id="codeHub.monitors.serial.autoScroll"
                        />
                    </label>
                    <div className={styles.footerActions}>
                        <button
                            className={styles.secondaryButton}
                            onClick={clearOutput}
                        >
                            <FormattedMessage
                                defaultMessage="Clear"
                                description="Button that empties the serial monitor output"
                                id="codeHub.monitors.serial.clear"
                            />
                        </button>
                        <button
                            className={styles.primaryButton}
                            data-stop={isListening}
                            disabled={!isConnected}
                            onClick={handleToggleListening}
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
                    </div>
                </React.Fragment>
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
                <textarea
                    ref={outputRef}
                    className={styles.terminal}
                    readOnly
                    value={output}
                    placeholder={'// ...'}
                />
                <form
                    className={styles.sendRow}
                    onSubmit={handleSend}
                >
                    <input
                        className={styles.sendInput}
                        type="text"
                        placeholder={intl.formatMessage(messages.placeholder)}
                        value={inputValue}
                        disabled={!isConnected}
                        onChange={handleChangeInput}
                    />
                    <button
                        className={styles.primaryButton}
                        type="submit"
                        disabled={!isConnected || !inputValue}
                    >
                        <FormattedMessage
                            defaultMessage="Send"
                            description="Button that sends the typed text to the board"
                            id="codeHub.monitors.serial.send"
                        />
                    </button>
                </form>
            </div>
        </MonitorShell>
    );
};

SerialMonitor.propTypes = {
    intl: intlShape.isRequired,
    onBack: PropTypes.func,
    onClose: PropTypes.func.isRequired
};

export default injectIntl(SerialMonitor);
