import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import React, {useCallback, useState} from 'react';

import MonitorShell from './monitor-shell.jsx';
import SerialMonitor from './serial-monitor.jsx';
import HumidityMonitor from './humidity-monitor.jsx';
import LuminosityMonitor from './luminosity-monitor.jsx';
import {useBoardConnection} from '../../lib/use-serial-line';
import {getMlVisionExtension} from '../../lib/ml-vision-extension/instance';
import styles from './board-monitors.css';

const messages = defineMessages({
    title: {
        defaultMessage: 'Monitors',
        description: 'Title of the window that lists the board monitoring tools',
        id: 'codeHub.monitors.title'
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

// O bi-eye-fill da referência, traçado igual: a íris é um VAZIO entre o
// branco do olho e a pupila (o fundo roxo do card aparece por ali). Pintar a
// pupila de branco, como eu tinha feito, dava um olho todo branco sem desenho
// nenhum dentro.
const EyeIcon = () => (
    <svg
        viewBox="0 0 16 16"
        fill="currentColor"
    >
        <path d="M10.5 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z" />
        <path d="M0 8s3-5.5 8-5.5S16 8 16 8s-3 5.5-8 5.5S0 8 0 8zm8 3.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" />
    </svg>
);

const SunIcon = () => (
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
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

const TOOLS = [
    {
        id: 'serial',
        icon: <TerminalIcon />,
        label: (
            <FormattedMessage
                defaultMessage="Serial"
                description="Name of the serial terminal in the monitors menu"
                id="codeHub.monitors.card.serial"
            />
        )
    },
    {
        id: 'humidity',
        icon: <DropIcon />,
        label: (
            <FormattedMessage
                defaultMessage="Humidity"
                description="Name of the humidity monitor in the monitors menu"
                id="codeHub.monitors.card.humidity"
            />
        )
    },
    {
        id: 'light',
        icon: <SunIcon />,
        label: (
            <FormattedMessage
                defaultMessage="Light"
                description="Name of the light monitor in the monitors menu"
                id="codeHub.monitors.card.light"
            />
        )
    },
    {
        id: 'camera',
        icon: <EyeIcon />,
        label: (
            <FormattedMessage
                defaultMessage="AI camera"
                description="Name of the Vision Lab camera in the monitors menu"
                id="codeHub.monitors.card.camera"
            />
        )
    }
];

const MONITORS = {
    serial: SerialMonitor,
    humidity: HumidityMonitor,
    light: LuminosityMonitor
};

/**
 * Menu das ferramentas de monitoramento da placa (portado do ToolsModal do
 * hub-web) e o monitor aberto no momento.
 *
 * Diferença de lá: nenhum monitor toma a porta pra si - todos leem "de carona"
 * a conexão que o botão Conectar já abriu (ver lib/use-serial-line.js). Por
 * isso aqui não existe o aviso de "conecte primeiro" travando a entrada: dá
 * pra abrir, ver o layout e conectar depois; o que fica desabilitado é só o
 * botão de começar a leitura.
 * @param {object} props - ver BoardMonitors.propTypes.
 * @returns {React.Element} o menu ou o monitor ativo.
 */
const BoardMonitors = ({intl, onClose}) => {
    const isConnected = useBoardConnection();
    const [activeTool, setActiveTool] = useState(null);
    const [needsVisionLab, setNeedsVisionLab] = useState(false);

    const handleOpenTool = useCallback(event => {
        const toolId = event.currentTarget.dataset.toolId;
        // A câmera não é um monitor daqui: é a janela de reconhecimento da
        // extensão Vision Lab, que flutua por cima do editor. O card só abre
        // ela e sai da frente - e, sem a extensão adicionada ao projeto, diz
        // o que fazer em vez de não responder ao clique.
        if (toolId === 'camera') {
            const visionLab = getMlVisionExtension();
            if (!visionLab) {
                setNeedsVisionLab(true);
                return;
            }
            visionLab.openWindow();
            onClose();
            return;
        }
        setActiveTool(toolId);
    }, [onClose]);
    const handleBack = useCallback(() => setActiveTool(null), []);

    if (activeTool) {
        const Monitor = MONITORS[activeTool];
        return (
            <Monitor
                onBack={handleBack}
                onClose={onClose}
            />
        );
    }

    return (
        <MonitorShell
            accent="menu"
            icon={<TerminalIcon />}
            title={intl.formatMessage(messages.title)}
            subtitle={
                <FormattedMessage
                    defaultMessage="Board tools"
                    description="Subtitle of the monitors menu"
                    id="codeHub.monitors.subtitle"
                />
            }
            onClose={onClose}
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
                {needsVisionLab && (
                    <p className={styles.warning}>
                        <FormattedMessage
                            // eslint-disable-next-line max-len
                            defaultMessage="To use the camera, add the Vision Lab extension first (the button at the bottom left of the blocks)."
                            description="Shown when opening the camera without the Vision Lab extension added"
                            id="codeHub.monitors.needsVisionLab"
                        />
                    </p>
                )}
                <div className={styles.toolGrid}>
                    {TOOLS.map(tool => (
                        <button
                            key={tool.id}
                            className={styles.toolCard}
                            data-accent={tool.id}
                            data-tool-id={tool.id}
                            onClick={handleOpenTool}
                        >
                            <span className={styles.toolIcon}>{tool.icon}</span>
                            <span className={styles.toolLabel}>{tool.label}</span>
                        </button>
                    ))}
                </div>
            </div>
        </MonitorShell>
    );
};

BoardMonitors.propTypes = {
    intl: intlShape.isRequired,
    onClose: PropTypes.func.isRequired
};

export default injectIntl(BoardMonitors);
