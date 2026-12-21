/**
 * Extensão ESP32 — blocos de GPIO em tempo real via MicroPython/Web Serial.
 *
 * Irmã da extensão PiBoard, mas para uma placa ESP32 "pelada" (sem nada
 * montado) rodando MicroPython, em vez do Arduino/Firmata da PiBoard. As duas
 * são extensões separadas — cada uma com seu próprio card na biblioteca — em
 * vez de uma escolha dentro da mesma extensão: assim escolher a extensão já É
 * escolher a placa, sem precisar de um seletor extra depois de clicar em
 * conectar.
 *
 * A lógica de protocolo mora em `micropython-board.js` (raw REPL puro, sem
 * agente gravado na placa); aqui só moram os blocos e a interface de conexão.
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';

import WebSerialLink, {SerialStatus, isSupported as isWebSerialSupported} from '../board-serial/web-serial';
import MicroPythonBoard from './micropython-board';
import {detectMicroPython, flashMicroPythonToPort, waitForMicroPythonRepl} from './micropython-firmware';
import {Esp32PrepOverlay} from './esp32-modal';

import esp32IconURI from '../libraries/extensions/esp32/esp32-icon.png';

const EXTENSION_ID = 'esp32';

// O REPL do MicroPython fala a 115200 baud — diferente dos 57600 do Firmata
// da PiBoard, e é por isso que ESP32 e PiBoard não podiam ser a mesma
// extensão escolhendo a placa depois de abrir a porta: o baud faz parte da
// escolha, e a porta já precisa abrir no valor certo.
const BAUD_RATE = 115200;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const PRIMARY_COLOR = '#4F8EF7';
const SECONDARY_COLOR = '#3B76D6';

/**
 * GPIOs do ESP32 que servem de saída.
 *
 * 6-11 estão presos à memória flash e derrubam a placa. 34-39 são só entrada.
 * 12 é strapping: se estiver em nível alto no boot, a placa escolhe a tensão
 * errada para a flash e não sobe — fora do menu é mais seguro do que explicar.
 */
const OUTPUT_PINS = [2, 4, 5, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33];

/** Os de saída mais os que só servem de entrada. */
const INPUT_PINS = OUTPUT_PINS.concat([34, 35, 36, 39]);

/**
 * Canais do ADC1. O ADC2 (pinos 0, 2, 4, 12-15, 25-27) para de funcionar
 * quando o Wi-Fi liga, então não entra no menu.
 */
const ANALOG_PINS = [32, 33, 34, 35, 36, 39];

const asStrings = pins => pins.map(String);

const outputPinMenu = () => asStrings(OUTPUT_PINS);
const digitalPinMenu = () => asStrings(INPUT_PINS);
const analogPinMenu = () => asStrings(ANALOG_PINS);

class Esp32Extension {
    constructor (runtime) {
        this.runtime = runtime;

        this.link = new WebSerialLink();
        this.board = new MicroPythonBoard(this.link);
        this.board.onWarning(message => this._showToast(message, 'warning'));

        // Desconexão pedida pelo usuário não é queda: sem esta marca, clicar em
        // "desconectar" também dispararia o aviso de conexão perdida.
        this._userDisconnecting = false;
        this._wasConnected = false;

        this.link.onStatusChange(status => {
            if (this.runtime) this.runtime.requestToolboxExtensionsUpdate();

            if (status === SerialStatus.CONNECTED) {
                this._wasConnected = true;
                return;
            }

            if (this._wasConnected && !this._userDisconnecting) {
                this._showToast(formatMessage({
                    id: 'esp32.connectionLost',
                    default: 'Connection to the ESP32 was lost. Check the cable and connect again.',
                    description: 'Shown when the board connection drops on its own'
                }), 'error');
            }
            this._wasConnected = false;
        });

        // "Parar tudo" também para a placa: sem isto uma saída continua ligada
        // depois que o projeto para.
        //
        // Mesmo cuidado da extensão PiBoard: a bandeira verde passa por aqui
        // também, porque `runtime.greenFlag()` chama `stopAll()` antes de
        // iniciar os scripts. O PROJECT_START que vem logo depois, ainda no
        // mesmo passo síncrono, cancela o desligamento; um "parar" de verdade
        // não emite PROJECT_START e segue desligando tudo.
        this._stopAllTimer = null;
        this.runtime.on('PROJECT_STOP_ALL', () => {
            clearTimeout(this._stopAllTimer);
            this._stopAllTimer = setTimeout(() => this.board.allOff(), 0);
        });
        this.runtime.on('PROJECT_START', () => {
            clearTimeout(this._stopAllTimer);
            this._stopAllTimer = null;
        });

        this._loader = null;

        if (typeof window !== 'undefined') {
            window.addEventListener('message', event => {
                if (event && event.data && event.data.type === 'picode:release-serial' && this.link.isConnected) {
                    this._userDisconnecting = true;
                    Promise.resolve()
                        .then(() => this.board.allOff())
                        .catch(() => {})
                        .then(() => this.link.disconnect())
                        .catch(() => {})
                        .then(() => {
                            this._userDisconnecting = false;
                        });
                }
            });
        }
    }

    get isConnected () {
        return this.link.isConnected && this.board.ready;
    }

    getInfo () {
        return {
            id: EXTENSION_ID,
            name: 'ESP32',
            blockIconURI: esp32IconURI,
            menuIconURI: esp32IconURI,
            color1: PRIMARY_COLOR,
            color2: SECONDARY_COLOR,
            blocks: [
                {
                    blockType: BlockType.BUTTON,
                    text: this.isConnected ?
                        formatMessage({
                            id: 'esp32.disconnectButton',
                            default: 'Disconnect ESP32',
                            description: 'Button that closes the connection to the board'
                        }) :
                        formatMessage({
                            id: 'esp32.connectButton',
                            default: 'Connect ESP32',
                            description: 'Button that opens the serial port picker'
                        }),
                    func: 'connectBoard'
                },
                {
                    opcode: 'isBoardConnected',
                    blockType: BlockType.BOOLEAN,
                    text: formatMessage({
                        id: 'esp32.isConnected',
                        default: 'ESP32 connected?',
                        description: 'Reports whether the board is connected'
                    })
                },
                '---',
                {
                    opcode: 'setPin',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'esp32.setPin',
                        default: 'set pin [PIN] to [STATE]',
                        description: 'Turn a digital pin on or off'
                    }),
                    arguments: {
                        PIN: {type: ArgumentType.STRING, menu: 'outputPins', defaultValue: '2'},
                        STATE: {type: ArgumentType.STRING, menu: 'pinStates', defaultValue: 'HIGH'}
                    }
                },
                {
                    opcode: 'setPwm',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'esp32.setPwm',
                        default: 'set pin [PIN] intensity to [VALUE]',
                        description: 'Write a PWM value to a pin'
                    }),
                    arguments: {
                        PIN: {type: ArgumentType.STRING, menu: 'outputPins', defaultValue: '13'},
                        VALUE: {type: ArgumentType.NUMBER, defaultValue: 128}
                    }
                },
                {
                    opcode: 'moveServo',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'esp32.moveServo',
                        default: 'move servo on pin [PIN] to [DEGREE]',
                        description: 'Move a servo motor'
                    }),
                    arguments: {
                        PIN: {type: ArgumentType.STRING, menu: 'outputPins', defaultValue: '13'},
                        DEGREE: {type: ArgumentType.ANGLE, defaultValue: 90}
                    }
                },
                '---',
                {
                    opcode: 'readDigital',
                    blockType: BlockType.BOOLEAN,
                    text: formatMessage({
                        id: 'esp32.readDigital',
                        default: 'digital pin [PIN] on?',
                        description: 'Read a digital pin'
                    }),
                    arguments: {
                        PIN: {type: ArgumentType.STRING, menu: 'digitalPins', defaultValue: '4'}
                    }
                },
                {
                    opcode: 'readAnalog',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({
                        id: 'esp32.readAnalog',
                        default: 'analog pin [PIN]',
                        description: 'Read an analog pin'
                    }),
                    arguments: {
                        PIN: {type: ArgumentType.STRING, menu: 'analogPins', defaultValue: '34'}
                    }
                },
                {
                    opcode: 'readUltrasonic',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({
                        id: 'esp32.ultrasonic',
                        default: 'distance trig [TRIG] echo [ECHO] in [UNIT]',
                        description: 'Read an HC-SR04 distance sensor'
                    }),
                    arguments: {
                        TRIG: {type: ArgumentType.STRING, menu: 'outputPins', defaultValue: '5'},
                        ECHO: {type: ArgumentType.STRING, menu: 'digitalPins', defaultValue: '18'},
                        UNIT: {type: ArgumentType.STRING, menu: 'distanceUnits', defaultValue: 'CM'}
                    }
                }
            ],
            menus: {
                digitalPins: {acceptReporters: true, items: digitalPinMenu()},
                outputPins: {acceptReporters: true, items: outputPinMenu()},
                analogPins: {acceptReporters: true, items: analogPinMenu()},
                pinStates: {
                    acceptReporters: false,
                    items: [
                        {
                            text: formatMessage({
                                id: 'esp32.stateOn',
                                default: 'on',
                                description: 'Pin state: high'
                            }),
                            value: 'HIGH'
                        },
                        {
                            text: formatMessage({
                                id: 'esp32.stateOff',
                                default: 'off',
                                description: 'Pin state: low'
                            }),
                            value: 'LOW'
                        }
                    ]
                },
                distanceUnits: {
                    acceptReporters: false,
                    items: [
                        {
                            text: formatMessage({
                                id: 'esp32.unitCm',
                                default: 'cm',
                                description: 'Centimeters'
                            }),
                            value: 'CM'
                        },
                        {
                            text: formatMessage({
                                id: 'esp32.unitInch',
                                default: 'in',
                                description: 'Inches'
                            }),
                            value: 'IN'
                        }
                    ]
                }
            }
        };
    }

    // ── Conexão e Preparação Automática ─────────────────────────────────────

    _getLoader () {
        if (!this._loader) {
            this._loader = new Esp32PrepOverlay();
        }
        return this._loader;
    }

    async connectBoard () {
        if (!isWebSerialSupported()) {
            this._showToast(formatMessage({
                id: 'esp32.unsupported',
                default: 'This browser does not support serial ports. Use Chrome, Edge or Opera on a computer.',
                description: 'Shown when the Web Serial API is missing'
            }), 'error');
            return;
        }

        if (this.isConnected) {
            this._userDisconnecting = true;
            try {
                await this.board.allOff().catch(() => {});
                await this.link.disconnect();
            } finally {
                this._userDisconnecting = false;
            }
            if (this.runtime) this.runtime.requestToolboxExtensionsUpdate();
            this._showToast(formatMessage({
                id: 'esp32.disconnected',
                default: 'ESP32 disconnected.',
                description: 'Shown after disconnecting'
            }), 'info');
            return;
        }

        const loader = this._getLoader();
        let loaderOpened = false;

        try {
            // O seletor Web Serial precisa abrir direto no gesto do usuário.
            await this.link.requestAndConnect({baudRate: BAUD_RATE});
            const port = this.link.port;
            // eslint-disable-next-line no-console
            console.info('[ESP32] porta aberta');
            loader.showChecking(formatMessage({
                id: 'esp32.loader.checkingTitle',
                default: 'Verificando sua placa…',
                description: 'Short label while checking if ESP32 has MicroPython'
            }));
            await this.link.setSignals({dataTerminalReady: false, requestToSend: false});
            await delay(350);

            const hasMicroPython = await detectMicroPython(this.link);
            // eslint-disable-next-line no-console
            console.info('[ESP32] detectMicroPython ->', hasMicroPython);
            if (!hasMicroPython) {
                // eslint-disable-next-line no-console
                console.info('[ESP32] gravando firmware');
                const needsPrepTitle = formatMessage({
                    id: 'esp32.loader.needsPrepTitle',
                    default: 'Sua placa precisa ser preparada para este ambiente',
                    description: 'Title shown when ESP32 lacks MicroPython'
                });
                const needsPrepSubtitle = formatMessage({
                    id: 'esp32.loader.needsPrepSubtitle',
                    default: 'Iniciando a preparação automática com MicroPython. Isso pode levar alguns minutos — ' +
                        'se não começar, segure o botão BOOT por alguns segundos.',
                    description: 'Subtitle shown when starting automatic MicroPython preparation'
                });

                loader.open({
                    phase: 'preparing',
                    title: needsPrepTitle,
                    subtitle: needsPrepSubtitle
                });
                loaderOpened = true;

                this._userDisconnecting = true;
                try {
                    await this.link.disconnect();
                } finally {
                    this._userDisconnecting = false;
                }

                await flashMicroPythonToPort(port, {
                    onStage: stage => {
                        if (stage === 'downloading') {
                            loader.update({
                                phase: 'preparing',
                                title: needsPrepTitle,
                                subtitle: formatMessage({
                                    id: 'esp32.loader.downloadingSubtitle',
                                    default: 'Baixando o firmware do MicroPython…',
                                    description: 'Subtitle while downloading MicroPython firmware'
                                })
                            });
                        } else if (stage === 'flashing') {
                            loader.update({
                                phase: 'flashing',
                                title: formatMessage({
                                    id: 'esp32.loader.flashingTitle',
                                    default: 'Preparando sua placa com MicroPython…',
                                    description: 'Title while flashing MicroPython'
                                }),
                                subtitle: formatMessage({
                                    id: 'esp32.loader.flashingSubtitle',
                                    default: 'Não desconecte o cabo USB. Se a gravação não iniciar, segure o botão BOOT por alguns segundos.',
                                    description: 'Subtitle while flashing MicroPython'
                                }),
                                progress: 0
                            });
                        } else if (stage === 'rebooting') {
                            loader.update({
                                phase: 'rebooting',
                                title: formatMessage({
                                    id: 'esp32.loader.rebootingTitle',
                                    default: 'Finalizando a preparação…',
                                    description: 'Title while rebooting ESP32 after flashing'
                                }),
                                subtitle: formatMessage({
                                    id: 'esp32.loader.rebootingSubtitle',
                                    default: 'Reiniciando o ESP32 e conectando ao ambiente.',
                                    description: 'Subtitle while rebooting ESP32 after flashing'
                                }),
                                progress: null
                            });
                        }
                    },
                    onProgress: progress => loader.update({
                        phase: 'flashing',
                        title: formatMessage({
                            id: 'esp32.loader.flashingTitle',
                            default: 'Preparando sua placa com MicroPython…',
                            description: 'Title while flashing MicroPython'
                        }),
                        subtitle: formatMessage({
                            id: 'esp32.loader.flashingSubtitle',
                            default: 'Não desconecte o cabo USB. Se a gravação não iniciar, segure o botão BOOT por alguns segundos.',
                            description: 'Subtitle while flashing MicroPython'
                        }),
                        progress
                    })
                });

                await this.link.connect(port, {baudRate: BAUD_RATE});
                await this.link.setSignals({dataTerminalReady: false, requestToSend: false});
                // eslint-disable-next-line no-console
                console.info('[ESP32] aguardando boot MicroPython');
                await waitForMicroPythonRepl(this.link, 12000);
            }

            // eslint-disable-next-line no-console
            console.info('[ESP32] handshake');
            await this.board.handshake();

            // Só aqui a placa está pronta de fato, então atualizamos a paleta
            // para o botão trocar para "Desconectar ESP32".
            if (this.runtime) this.runtime.requestToolboxExtensionsUpdate();
            loader.hideChecking();

            if (hasMicroPython) {
                this._showToast(formatMessage({
                    id: 'esp32.connected',
                    default: 'ESP32 connected!',
                    description: 'Shown after a successful connection'
                }), 'success');
            } else {
                loader.update({
                    phase: 'success',
                    title: formatMessage({
                        id: 'esp32.loader.preparedTitle',
                        default: 'Placa preparada e conectada!',
                        description: 'Title after MicroPython auto-preparation completes'
                    }),
                    subtitle: formatMessage({
                        id: 'esp32.loader.preparedSubtitle',
                        default: 'O MicroPython foi instalado e seu ESP32 está pronto para este ambiente.',
                        description: 'Subtitle after MicroPython auto-preparation completes'
                    })
                });
            }
        } catch (error) {
            loader.hideChecking();
            if (error && error.name === 'NotFoundError') {
                return;
            }
            // eslint-disable-next-line no-console
            console.error('[ESP32] falha ao conectar/preparar:', error && error.name, error && error.message, error);
            await this.link.disconnect().catch(() => {});

            const detail = error && (error.message || error.name);
            const message = this._connectionErrorMessage(error);
            const errorMessage = detail && detail !== message ? `${message} [${detail}]` : (detail || message);

            if (loaderOpened) {
                loader.update({
                    phase: 'failure',
                    title: formatMessage({
                        id: 'esp32.loader.failureTitle',
                        default: 'Não foi possível preparar a placa',
                        description: 'ESP32 loader failure title'
                    }),
                    errorMessage
                });
            } else {
                this._showToast(errorMessage, 'error');
            }
        }
    }

    /**
     * Escolhe a mensagem de falha mais útil para o que deu errado.
     * @param {?Error} error - o erro que veio da conexão.
     * @returns {string} mensagem para o toast.
     */
    _connectionErrorMessage (error) {
        const code = (error && error.message) || '';
        const name = error && error.name;

        if (code.startsWith('MICROPYTHON_NO_REPL') || code.startsWith('MICROPYTHON_TIMEOUT') ||
            code.startsWith('MICROPYTHON_DISCONNECTED') || code.startsWith('MICROPYTHON_PRELUDE_FAILED')) {
            return formatMessage({
                id: 'esp32.noMicroPython',
                default: 'The board did not answer as a MicroPython board. Check that MicroPython is ' +
                    'installed on it and that no other program is using the port.',
                description: 'Shown when the MicroPython REPL never answers'
            });
        }
        // `NetworkError`/`InvalidStateError` são o navegador dizendo que não
        // conseguiu abrir a porta — quase sempre porque outro programa
        // (Arduino IDE, Thonny, PuTTY, esptool) ainda está com ela aberta, ou
        // porque o Windows não liberou o driver a tempo de uma tentativa
        // anterior.
        if (name === 'NetworkError' || name === 'InvalidStateError') {
            return formatMessage({
                id: 'esp32.portBusy',
                default: 'Could not open the port: it seems to be in use by another program (Arduino IDE, ' +
                    'Thonny, PuTTY…). Close it, unplug and replug the board, then try again.',
                description: 'Shown when the browser fails to open a port that is held elsewhere'
            });
        }
        if (name === 'SecurityError') {
            return formatMessage({
                id: 'esp32.gestureLost',
                default: 'The browser blocked the connection request. Click "Connect ESP32" again.',
                description: 'Shown when the browser rejects the port request for lacking a user gesture'
            });
        }
        return formatMessage({
            id: 'esp32.connectionFailed',
            default: 'Could not connect to the board. Check the cable and close any other program using the port.',
            description: 'Shown when connecting fails'
        });
    }

    isBoardConnected () {
        return this.isConnected;
    }

    // ── Saídas ──────────────────────────────────────────────────────────────

    setPin (args) {
        const pin = parseInt(args.PIN, 10);
        if (isNaN(pin)) return;
        return this.board.setDigital(pin, args.STATE === 'HIGH');
    }

    setPwm (args) {
        const pin = parseInt(args.PIN, 10);
        if (isNaN(pin)) return;
        return this.board.setPwm(pin, Number(args.VALUE));
    }

    moveServo (args) {
        const pin = parseInt(args.PIN, 10);
        if (isNaN(pin)) return;
        return this.board.setServo(pin, Number(args.DEGREE));
    }

    // ── Entradas ────────────────────────────────────────────────────────────

    readDigital (args) {
        const pin = parseInt(args.PIN, 10);
        if (isNaN(pin)) return false;
        return this.board.getDigital(pin);
    }

    readAnalog (args) {
        return this.board.getAnalog(args.PIN);
    }

    async readUltrasonic (args) {
        const trig = parseInt(args.TRIG, 10);
        const echo = parseInt(args.ECHO, 10);
        if (isNaN(trig) || isNaN(echo)) return 0;
        const cm = await this.board.getUltrasonic(trig, echo);
        return args.UNIT === 'IN' ? Math.round((cm / 2.54) * 10) / 10 : cm;
    }

    // ── Avisos ──────────────────────────────────────────────────────────────

    _showToast (message, kind = 'info', timeout = 5000) {
        if (typeof document === 'undefined') return;

        if (!this._toastEl) {
            this._toastEl = document.createElement('div');
            this._toastEl.style.cssText = [
                'position: fixed', 'left: 50%', 'bottom: 24px', 'transform: translateX(-50%)',
                'z-index: 100000', 'padding: 12px 20px', 'border-radius: 10px',
                'font-family: Helvetica, Arial, sans-serif', 'font-size: 14px', 'font-weight: 600',
                'color: #fff', 'max-width: min(520px, 92vw)', 'text-align: center',
                'box-shadow: 0 8px 24px rgba(0,0,0,0.25)', 'display: none'
            ].join(';');
            document.body.appendChild(this._toastEl);
        }

        const backgrounds = {
            info: '#334155',
            success: PRIMARY_COLOR,
            warning: '#D97706',
            error: '#DC2626'
        };
        this._toastEl.style.background = backgrounds[kind] || backgrounds.info;
        this._toastEl.textContent = message;
        this._toastEl.style.display = 'block';

        clearTimeout(this._toastTimer);
        if (timeout > 0) {
            this._toastTimer = setTimeout(() => this._hideToast(), timeout);
        }
    }

    _hideToast () {
        clearTimeout(this._toastTimer);
        if (this._toastEl) this._toastEl.style.display = 'none';
    }
}

export default Esp32Extension;
