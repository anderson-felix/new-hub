import {FormattedMessage} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';
import {createPortal} from 'react-dom';
import rocketImage from './rocket.png';
import styles from './upload-animation.css';

const FAILURE_COUNTDOWN_S = 3;

const RocketIcon = () => (
    <img
        className={styles.rocketIcon}
        src={rocketImage}
        draggable={false}
        alt=""
    />
);

const CheckIcon = () => (
    <svg
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#2ecc71"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

const ErrorIcon = () => (
    <svg
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#e74c3c"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <circle
            cx="12"
            cy="12"
            r="10"
        />
        <line
            x1="15"
            y1="9"
            x2="9"
            y2="15"
        />
        <line
            x1="9"
            y1="9"
            x2="15"
            y2="15"
        />
    </svg>
);

class UploadAnimation extends React.Component {
    constructor (props) {
        super(props);
        this.state = {countdown: FAILURE_COUNTDOWN_S};
    }
    componentDidUpdate (prevProps) {
        if (this.props.phase === 'failure' && prevProps.phase !== 'failure') {
            // setState não pode ser chamado direto e síncrono aqui (regra
            // react/no-did-update-set-state); adiar num timeout de 0ms tira a
            // chamada da pilha síncrona do componentDidUpdate.
            clearTimeout(this._resetCountdownTimeout);
            this._resetCountdownTimeout = setTimeout(() => this.setState({countdown: FAILURE_COUNTDOWN_S}), 0);
            clearInterval(this._countdownInterval);
            this._countdownInterval = setInterval(() => {
                this.setState(state => {
                    const next = state.countdown - 1;
                    if (next <= 0) {
                        clearInterval(this._countdownInterval);
                        if (this.props.onDismiss) this.props.onDismiss();
                        return {countdown: 0};
                    }
                    return {countdown: next};
                });
            }, 1000);
        }
        if (this.props.phase === 'success' && prevProps.phase !== 'success') {
            clearTimeout(this._successTimeout);
            this._successTimeout = setTimeout(() => {
                if (this.props.onDismiss) this.props.onDismiss();
            }, 2000);
        }
    }
    componentWillUnmount () {
        clearInterval(this._countdownInterval);
        clearTimeout(this._successTimeout);
        clearTimeout(this._resetCountdownTimeout);
    }
    render () {
        const {isVisible, phase, errorMessage, progress, isEsp32Cpp} = this.props;
        // 'firmware' (gravando o MicroPython na placa) é tão "voando" quanto o
        // upload em si - a placa já está recebendo bytes.
        const isFlying = phase === 'flying' || phase === 'firmware' || phase === 'success';

        return createPortal(
            <div
                className={styles.overlay}
                data-visible={isVisible}
                data-flying={isFlying}
                data-failing={phase === 'failure'}
            >
                <div className={styles.galaxyBackground}>
                    <div className={styles.nebula} />
                    <div className={`${styles.starLayer} ${styles.stars1}`} />
                    <div className={`${styles.starLayer} ${styles.stars2}`} />
                </div>

                <div
                    className={styles.rocketScene}
                    data-phase={phase}
                >
                    <RocketIcon />
                    <div className={styles.rocketFlames}>
                        <div className={styles.flameCore} />
                        <div className={styles.flameMid} />
                        <div className={styles.flameOuter} />
                    </div>
                </div>

                <div className={styles.feedback}>
                    {(phase === 'ready' || phase === 'compiling' || phase === 'checking' ||
                        phase === 'firmware' || phase === 'flying') && (
                        <h3 className={styles.loadingText}>
                            {phase === 'ready' && (
                                <FormattedMessage
                                    defaultMessage="Ready for launch..."
                                    description="Upload animation text before compiling starts"
                                    id="codeHub.uploadAnimation.ready"
                                />
                            )}
                            {phase === 'compiling' && (
                                <FormattedMessage
                                    defaultMessage="Compiling..."
                                    description="Upload animation text while compiling the sketch"
                                    id="codeHub.uploadAnimation.compiling"
                                />
                            )}
                            {phase === 'checking' && (
                                <FormattedMessage
                                    defaultMessage="Checking syntax..."
                                    description="Upload animation text while validating MicroPython syntax"
                                    id="codeHub.uploadAnimation.checking"
                                />
                            )}
                            {phase === 'flying' && (
                                <FormattedMessage
                                    defaultMessage="Uploading to the board..."
                                    description="Upload animation text while flashing the board"
                                    id="codeHub.uploadAnimation.flying"
                                />
                            )}
                            {/* Placa sem MicroPython (nova, ou que acabou de
                                receber um sketch C++): o firmware é gravado
                                antes do script - ver
                                lib/board-upload/micropython-firmware.js. */}
                            {phase === 'firmware' && (
                                <FormattedMessage
                                    defaultMessage="Your board doesn't have the interpreter installed"
                                    description="Upload animation title when the board has no MicroPython firmware"
                                    id="codeHub.uploadAnimation.firmware"
                                />
                            )}
                        </h3>
                    )}

                    {/* Gravar o firmware é uma etapa bem mais longa que o
                        resto do upload (minutos, não segundos) - a pessoa
                        precisa saber o que está acontecendo e que não travou,
                        daí a explicação e o percentual. */}
                    {/* Compilar roda num servidor externo e o tempo depende do
                        tamanho do código (e da placa) - sem esse aviso a tela
                        parada parece travada. Ver
                        lib/board-upload/compiler-service.js. */}
                    {phase === 'compiling' && (
                        <p className={styles.loadingNote}>
                            <FormattedMessage
                                defaultMessage="Compiling can take a moment, depending on the size of your code."
                                description="Small note shown while the code is being compiled"
                                id="codeHub.uploadAnimation.compileNote"
                            />
                        </p>
                    )}

                    {/* Gravar o ESP32 é escrever a imagem inteira da flash
                        (~1 MB via esptool), bem mais demorado que os poucos
                        KB do STK500 nas placas AVR. */}
                    {phase === 'flying' && isEsp32Cpp && (
                        <p className={styles.loadingNote}>
                            <FormattedMessage
                                defaultMessage="The ESP32 can take a little while."
                                description="Small note shown while flashing C++ to the ESP32"
                                id="codeHub.uploadAnimation.esp32FlyingNote"
                            />
                        </p>
                    )}

                    {phase === 'firmware' && (
                        <p className={styles.loadingNote}>
                            <FormattedMessage
                                // eslint-disable-next-line max-len
                                defaultMessage="I'm installing MicroPython so you can use it. This may take a few minutes."
                                description="Upload animation subtitle while flashing the MicroPython firmware"
                                id="codeHub.uploadAnimation.firmwareNote"
                            />
                        </p>
                    )}

                    {/* Barra só nas etapas que escrevem na placa: o envio em si
                        e a gravação do firmware do MicroPython. Compilar fica
                        sem barra de propósito - é uma requisição só ao backend,
                        sem nada pra medir. Quando o percentual existe (esptool
                        no ESP32, página a página no STK500 - ver
                        upload-esp32-sketch.js e stk500.js) ela preenche de
                        verdade; quando não dá pra medir (escrita do main.py,
                        que é rápida), corre solta em vez de mentir um número. */}
                    {(phase === 'firmware' || phase === 'flying') && (
                        <div
                            className={styles.progressBar}
                            data-indeterminate={typeof progress !== 'number'}
                        >
                            <div
                                className={styles.progressFill}
                                style={typeof progress === 'number' ? {width: `${progress}%`} : null}
                            />
                        </div>
                    )}

                    {phase === 'success' && (
                        <div className={styles.resultBox}>
                            <div
                                className={styles.resultIcon}
                                data-kind="success"
                            >
                                <CheckIcon />
                            </div>
                            <h2 className={styles.resultTitle}>
                                <FormattedMessage
                                    defaultMessage="Upload complete!"
                                    description="Upload animation title on success"
                                    id="codeHub.uploadAnimation.successTitle"
                                />
                            </h2>
                            <p className={styles.resultSubtitle}>
                                <FormattedMessage
                                    defaultMessage="Your code is now running on the board."
                                    description="Upload animation subtitle on success"
                                    id="codeHub.uploadAnimation.successSubtitle"
                                />
                            </p>
                        </div>
                    )}

                    {phase === 'failure' && (
                        <div className={styles.resultBox}>
                            <div
                                className={styles.resultIcon}
                                data-kind="failure"
                            >
                                <ErrorIcon />
                            </div>
                            <h2 className={styles.resultTitle}>
                                <FormattedMessage
                                    defaultMessage="Something went wrong"
                                    description="Upload animation title on failure"
                                    id="codeHub.uploadAnimation.failureTitle"
                                />
                            </h2>
                            <div className={styles.errorBox}>
                                {errorMessage || (
                                    <FormattedMessage
                                        defaultMessage="Connection or compilation error."
                                        description="Fallback upload error message"
                                        id="codeHub.uploadAnimation.genericError"
                                    />
                                )}
                            </div>
                            <div className={styles.countdown}>
                                <FormattedMessage
                                    defaultMessage="Closing in {seconds}s..."
                                    description="Countdown shown before the failure screen auto-closes"
                                    id="codeHub.uploadAnimation.closingIn"
                                    values={{seconds: this.state.countdown}}
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>,
            document.body
        );
    }
}

UploadAnimation.propTypes = {
    errorMessage: PropTypes.string,
    // Só o C++ no ESP32 grava a flash inteira; o MicroPython escreve um
    // main.py de alguns KB e acaba num piscar.
    isEsp32Cpp: PropTypes.bool,
    isVisible: PropTypes.bool,
    onDismiss: PropTypes.func,
    phase: PropTypes.oneOf(['ready', 'compiling', 'checking', 'firmware', 'flying', 'success', 'failure', '']),
    progress: PropTypes.number
};

export default UploadAnimation;
