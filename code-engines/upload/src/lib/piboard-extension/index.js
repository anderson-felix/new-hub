/**
 * Extensão PiBoard® — blocos de placa em tempo real via Firmata/Web Serial.
 *
 * Portada da versão do hub-web. A lógica de protocolo e, principalmente, o
 * controle de fluxo que protege a memória do Arduino ficam no `firmata-board`;
 * aqui só moram os blocos e a interface de conexão.
 *
 * Irmã da extensão ESP32 (`esp32-extension`), mas para a placa PiBoard
 * montada (Arduino + Firmata) em vez de um ESP32 pelado rodando MicroPython —
 * são extensões separadas, cada uma com seu card na biblioteca, porque as
 * duas placas falam protocolos e velocidades de porta diferentes: a escolha
 * de extensão já É a escolha de placa, sem precisar de um seletor depois de
 * clicar em conectar.
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';

import WebSerialLink, {SerialStatus, isSupported as isWebSerialSupported} from '../board-serial/web-serial';
import FirmataBoard from './firmata-board';
import {flashPiBoardFirmata} from './piboard-firmware';

import piboardIconURI from '../libraries/extensions/piboard/piboard-icon.svg';

const EXTENSION_ID = 'piboard';

/**
 * Velocidade da serial do firmware Firmata da PiBoard.
 *
 * NÃO é escolha nossa: é o `Serial.begin()` que está gravado na placa, e o
 * mesmo número que o hub-web usa para falar com ela. Baud errado não dá erro
 * nenhum — a porta abre normalmente e a placa recebe os bytes desalinhados,
 * descarta tudo e fica muda, que é indistinguível de "conectado e parado".
 * Por isso o `handshake()` exige resposta antes de dar a conexão como boa.
 */
const DEFAULT_BAUD_RATE = 9600;

const PRIMARY_COLOR = '#00C896';
const SECONDARY_COLOR = '#00A87D';

/** Semáforo da PiBoard: cores fixas em pinos fixos. */
const TRAFFIC_LIGHT_PINS = {
    RED: 13,
    YELLOW: 12,
    GREEN: 4
};

/** Ponte H da PiBoard: cada motor ocupa dois pinos. */
const MOTOR_PINS = {
    MOTOR_A: [9, 6],
    MOTOR_B: [10, 5]
};

/** Pino do botão embutido na placa (ativo em nível baixo). */
const BOARD_BUTTON_PIN = 2;

/**
 * Pinos analógicos também são pinos digitais no Arduino: A0 é o digital 14.
 * A6/A7 do Nano são só entrada analógica, por isso ficam de fora.
 */
const ANALOG_AS_DIGITAL = {
    A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19
};

const digitalPinMenu = () =>
    ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13'];

const outputPinMenu = () =>
    ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13',
        'A0', 'A1', 'A2', 'A3', 'A4', 'A5'];

const analogPinMenu = () => ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'];

const resolvePin = value => {
    const key = String(value).toUpperCase();
    if (Object.prototype.hasOwnProperty.call(ANALOG_AS_DIGITAL, key)) {
        return ANALOG_AS_DIGITAL[key];
    }
    return parseInt(value, 10);
};

class PiBoardExtension {
    constructor (runtime) {
        this.runtime = runtime;

        this.link = new WebSerialLink();
        this.board = new FirmataBoard(this.link);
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

            // A queda é silenciosa por natureza: os blocos simplesmente param
            // de ter efeito, porque `send()` descarta comandos com a porta
            // fechada. Sem este aviso o usuário fica clicando em blocos que não
            // fazem nada e não tem como saber por quê.
            if (this._wasConnected && !this._userDisconnecting) {
                this._showToast(formatMessage({
                    id: 'piboard.connectionLost',
                    default: 'Connection to the board was lost. Check the cable and connect again.',
                    description: 'Shown when the board connection drops on its own'
                }), 'error');
            }
            this._wasConnected = false;
        });

        // "Parar tudo" também para a placa: sem isto um motor continua girando
        // depois que o projeto para.
        //
        // Só que a bandeira verde TAMBÉM passa por aqui: `runtime.greenFlag()`
        // chama `stopAll()` antes de iniciar os scripts. Desligar na hora fazia
        // o `allOff()` — que é assíncrono e caminha pino a pino — continuar
        // rodando depois que os scripts já tinham começado, apagando os
        // primeiros comandos deles e cancelando o reporting que os blocos de
        // leitura acabavam de ligar.
        //
        // Por isso adiamos um tique: `greenFlag()` emite PROJECT_START logo em
        // seguida, ainda no mesmo passo síncrono, e esse aviso cancela o
        // desligamento. Um "parar" de verdade não emite PROJECT_START, então
        // segue desligando tudo.
        this._stopAllTimer = null;
        this.runtime.on('PROJECT_STOP_ALL', () => {
            clearTimeout(this._stopAllTimer);
            this._stopAllTimer = setTimeout(() => this.board.allOff(), 0);
        });
        this.runtime.on('PROJECT_START', () => {
            clearTimeout(this._stopAllTimer);
            this._stopAllTimer = null;
        });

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
            name: 'PiBoard',
            blockIconURI: piboardIconURI,
            menuIconURI: piboardIconURI,
            color1: PRIMARY_COLOR,
            color2: SECONDARY_COLOR,
            blocks: [
                {
                    blockType: BlockType.BUTTON,
                    text: this.isConnected ?
                        formatMessage({
                            id: 'piboard.disconnectButton',
                            default: 'Disconnect board',
                            description: 'Button that closes the connection to the board'
                        }) :
                        formatMessage({
                            id: 'piboard.connectButton',
                            default: 'Connect board',
                            description: 'Button that opens the serial port picker'
                        }),
                    func: 'connectBoard'
                },
                {
                    opcode: 'isBoardConnected',
                    blockType: BlockType.BOOLEAN,
                    text: formatMessage({
                        id: 'piboard.isConnected',
                        default: 'board connected?',
                        description: 'Reports whether the board is connected'
                    })
                },
                '---',
                {
                    opcode: 'setPin',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'piboard.setPin',
                        default: 'set pin [PIN] to [STATE]',
                        description: 'Turn a digital pin on or off'
                    }),
                    arguments: {
                        PIN: {type: ArgumentType.STRING, menu: 'outputPins', defaultValue: '13'},
                        STATE: {type: ArgumentType.STRING, menu: 'pinStates', defaultValue: 'HIGH'}
                    }
                },
                {
                    opcode: 'setPwm',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'piboard.setPwm',
                        default: 'set pin [PIN] intensity to [VALUE]',
                        description: 'Write a PWM value to a pin'
                    }),
                    arguments: {
                        PIN: {type: ArgumentType.STRING, menu: 'pwmPins', defaultValue: '9'},
                        VALUE: {type: ArgumentType.NUMBER, defaultValue: 128}
                    }
                },
                {
                    opcode: 'setTrafficLight',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'piboard.trafficLight',
                        default: 'set [COLOR] light to [STATE]',
                        description: 'Control the traffic light LEDs'
                    }),
                    arguments: {
                        COLOR: {type: ArgumentType.STRING, menu: 'trafficColors', defaultValue: 'RED'},
                        STATE: {type: ArgumentType.STRING, menu: 'pinStates', defaultValue: 'HIGH'}
                    }
                },
                {
                    opcode: 'moveServo',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'piboard.moveServo',
                        default: 'move servo on pin [PIN] to [DEGREE]',
                        description: 'Move a servo motor'
                    }),
                    arguments: {
                        PIN: {type: ArgumentType.STRING, menu: 'digitalPins', defaultValue: '9'},
                        DEGREE: {type: ArgumentType.ANGLE, defaultValue: 90}
                    }
                },
                '---',
                {
                    opcode: 'readDigital',
                    blockType: BlockType.BOOLEAN,
                    text: formatMessage({
                        id: 'piboard.readDigital',
                        default: 'digital pin [PIN] on?',
                        description: 'Read a digital pin'
                    }),
                    arguments: {
                        PIN: {type: ArgumentType.STRING, menu: 'digitalPins', defaultValue: '2'}
                    }
                },
                {
                    opcode: 'readAnalog',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({
                        id: 'piboard.readAnalog',
                        default: 'analog pin [PIN]',
                        description: 'Read an analog pin'
                    }),
                    arguments: {
                        PIN: {type: ArgumentType.STRING, menu: 'analogPins', defaultValue: 'A0'}
                    }
                },
                {
                    opcode: 'isButtonPressed',
                    blockType: BlockType.BOOLEAN,
                    text: formatMessage({
                        id: 'piboard.buttonPressed',
                        default: 'board button pressed?',
                        description: 'Read the button built into the board'
                    })
                },
                {
                    opcode: 'readUltrasonic',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({
                        id: 'piboard.ultrasonic',
                        default: 'distance trig [TRIG] echo [ECHO] in [UNIT]',
                        description: 'Read an HC-SR04 distance sensor'
                    }),
                    arguments: {
                        TRIG: {type: ArgumentType.STRING, menu: 'digitalPins', defaultValue: '9'},
                        ECHO: {type: ArgumentType.STRING, menu: 'digitalPins', defaultValue: '10'},
                        UNIT: {type: ArgumentType.STRING, menu: 'distanceUnits', defaultValue: 'CM'}
                    }
                },
                '---',
                {
                    opcode: 'runMotor',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'piboard.runMotor',
                        default: 'run motor [MOTOR] [DIRECTION]',
                        description: 'Run a DC motor at full speed'
                    }),
                    arguments: {
                        MOTOR: {type: ArgumentType.STRING, menu: 'motors', defaultValue: 'MOTOR_A'},
                        DIRECTION: {type: ArgumentType.STRING, menu: 'directions', defaultValue: 'CW'}
                    }
                },
                {
                    opcode: 'runMotorAtSpeed',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'piboard.runMotorAtSpeed',
                        default: 'run motor [MOTOR] [DIRECTION] at speed [SPEED]',
                        description: 'Run a DC motor at a given speed'
                    }),
                    arguments: {
                        MOTOR: {type: ArgumentType.STRING, menu: 'motors', defaultValue: 'MOTOR_A'},
                        DIRECTION: {type: ArgumentType.STRING, menu: 'directions', defaultValue: 'CW'},
                        SPEED: {type: ArgumentType.NUMBER, defaultValue: 50}
                    }
                },
                {
                    opcode: 'stopMotor',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'piboard.stopMotor',
                        default: 'stop motor [MOTOR]',
                        description: 'Stop a DC motor'
                    }),
                    arguments: {
                        MOTOR: {type: ArgumentType.STRING, menu: 'motorsWithAll', defaultValue: 'MOTOR_A'}
                    }
                }
            ],
            menus: {
                digitalPins: {acceptReporters: true, items: digitalPinMenu()},
                outputPins: {acceptReporters: true, items: outputPinMenu()},
                pwmPins: {acceptReporters: true, items: ['3', '5', '6', '9', '10', '11']},
                analogPins: {acceptReporters: true, items: analogPinMenu()},
                pinStates: {
                    acceptReporters: false,
                    items: [
                        {
                            text: formatMessage({
                                id: 'piboard.stateOn',
                                default: 'on',
                                description: 'Pin state: high'
                            }),
                            value: 'HIGH'
                        },
                        {
                            text: formatMessage({
                                id: 'piboard.stateOff',
                                default: 'off',
                                description: 'Pin state: low'
                            }),
                            value: 'LOW'
                        }
                    ]
                },
                trafficColors: {
                    acceptReporters: false,
                    items: [
                        {
                            text: formatMessage({
                                id: 'piboard.colorRed',
                                default: 'red',
                                description: 'Traffic light color'
                            }),
                            value: 'RED'
                        },
                        {
                            text: formatMessage({
                                id: 'piboard.colorYellow',
                                default: 'yellow',
                                description: 'Traffic light color'
                            }),
                            value: 'YELLOW'
                        },
                        {
                            text: formatMessage({
                                id: 'piboard.colorGreen',
                                default: 'green',
                                description: 'Traffic light color'
                            }),
                            value: 'GREEN'
                        }
                    ]
                },
                distanceUnits: {
                    acceptReporters: false,
                    items: [
                        {
                            text: formatMessage({
                                id: 'piboard.unitCm',
                                default: 'cm',
                                description: 'Centimeters'
                            }),
                            value: 'CM'
                        },
                        {
                            text: formatMessage({
                                id: 'piboard.unitInch',
                                default: 'in',
                                description: 'Inches'
                            }),
                            value: 'IN'
                        }
                    ]
                },
                motors: {acceptReporters: false, items: [{text: 'A', value: 'MOTOR_A'}, {text: 'B', value: 'MOTOR_B'}]},
                motorsWithAll: {
                    acceptReporters: false,
                    items: [
                        {text: 'A', value: 'MOTOR_A'},
                        {text: 'B', value: 'MOTOR_B'},
                        {
                            text: formatMessage({
                                id: 'piboard.motorAll',
                                default: 'A and B',
                                description: 'Both motors'
                            }),
                            value: 'MOTOR_ALL'
                        }
                    ]
                },
                directions: {
                    acceptReporters: false,
                    items: [
                        {
                            text: formatMessage({
                                id: 'piboard.clockwise',
                                default: 'clockwise',
                                description: 'Motor direction'
                            }),
                            value: 'CW'
                        },
                        {
                            text: formatMessage({
                                id: 'piboard.counterClockwise',
                                default: 'counter-clockwise',
                                description: 'Motor direction'
                            }),
                            value: 'CCW'
                        }
                    ]
                }
            }
        };
    }

    // ── Conexão ─────────────────────────────────────────────────────────────

    async connectBoard () {
        if (!isWebSerialSupported()) {
            this._showToast(formatMessage({
                id: 'piboard.unsupported',
                default: 'This browser does not support serial ports. Use Chrome, Edge or Opera on a computer.',
                description: 'Shown when the Web Serial API is missing'
            }), 'error');
            return;
        }

        if (this.isConnected) {
            this._userDisconnecting = true;
            try {
                await this.board.allOff();
                await this.link.disconnect();
            } finally {
                this._userDisconnecting = false;
            }
            this._showToast(formatMessage({
                id: 'piboard.disconnected',
                default: 'Board disconnected.',
                description: 'Shown after disconnecting'
            }), 'info');
            return;
        }

        try {
            this._showToast(formatMessage({
                id: 'piboard.connecting',
                default: 'Connecting to the board…',
                description: 'Shown while the board boots'
            }), 'info', 0);
            await this.link.requestAndConnect({baudRate: DEFAULT_BAUD_RATE});
            try {
                await this.board.handshake();
            } catch (handshakeError) {
                if (!handshakeError || handshakeError.name !== 'BoardNotRespondingError') {
                    throw handshakeError;
                }
                // A porta abriu mas a placa não respondeu ao Firmata (ex.: foi
                // gravado um sketch pelo Code Hub). Regravamos automaticamente o
                // StandardFirmata da PiBoard via STK500 e refazemos o handshake.
                const flashingLabel = formatMessage({
                    id: 'piboard.flashingFirmware',
                    default: 'Installing PiCode firmware on the board…',
                    description: 'Shown while StandardFirmata is being flashed automatically'
                });
                this._showToast(flashingLabel, 'info', 0);
                this._userDisconnecting = true;
                try {
                    await flashPiBoardFirmata(this.link, pct => {
                        this._showToast(`${flashingLabel} (${pct}%)`, 'info', 0);
                    });
                } catch (flashError) {
                    if (flashError && flashError.name === 'Stk500SyncError') {
                        throw handshakeError;
                    }
                    throw flashError;
                } finally {
                    this._userDisconnecting = false;
                }
                this._showToast(formatMessage({
                    id: 'piboard.connecting',
                    default: 'Connecting to the board…',
                    description: 'Shown while the board boots'
                }), 'info', 0);
                await this.board.handshake();
            }

            // O aviso de status do transporte chega quando a porta abre, e
            // nesse momento o handshake ainda não rodou — só aqui a placa está
            // pronta de fato, então é aqui que a paleta precisa de mais um
            // refresh (pro botão trocar para "desconectar").
            if (this.runtime) this.runtime.requestToolboxExtensionsUpdate();

            this._showToast(formatMessage({
                id: 'piboard.connected',
                default: 'Board connected!',
                description: 'Shown after a successful connection'
            }), 'success');
        } catch (error) {
            // O usuário fechar o seletor de portas não é erro.
            if (error && error.name === 'NotFoundError') {
                this._hideToast();
                return;
            }
            // eslint-disable-next-line no-console
            console.error('[PiBoard] falha ao conectar:', error && error.name, error && error.message, error);
            this._userDisconnecting = true;
            try {
                await this.link.disconnect();
            } finally {
                this._userDisconnecting = false;
            }

            const detail = error && (error.message || error.name);
            const message = this._connectionErrorMessage(error);
            this._showToast(detail ? `${message} [${detail}]` : message, 'error');
        }
    }

    /**
     * Escolhe a mensagem de falha mais útil para o que deu errado.
     * @param {?Error} error - o erro que veio da conexão.
     * @returns {string} mensagem para o toast.
     */
    _connectionErrorMessage (error) {
        const name = error && error.name;

        // `NetworkError`/`InvalidStateError` são o navegador dizendo que não
        // conseguiu abrir a porta — quase sempre porque outro programa
        // (Arduino IDE, monitor serial) ainda está com ela aberta, ou porque
        // o Windows não liberou o driver a tempo de uma tentativa anterior.
        if (name === 'NetworkError' || name === 'InvalidStateError') {
            return formatMessage({
                id: 'piboard.portBusy',
                default: 'Could not open the port: it seems to be in use by another program (Arduino IDE, ' +
                    'a serial monitor…). Close it, unplug and replug the board, then try again.',
                description: 'Shown when the browser fails to open a port that is held elsewhere'
            });
        }
        // A placa nunca respondeu: a porta abriu, mas do outro lado não há um
        // Firmata falando com a gente. Baud errado, sketch que não é Firmata,
        // ou cabo que só alimenta e não tem os fios de dados.
        if (name === 'BoardNotRespondingError') {
            return formatMessage({
                id: 'piboard.boardNotResponding',
                default: 'The port opened, but the board did not answer. Check that the PiCode firmware is ' +
                    'loaded on the board and that the cable carries data (not a charge-only cable).',
                description: 'Shown when the port opens but no Firmata board answers'
            });
        }
        if (name === 'SecurityError') {
            return formatMessage({
                id: 'piboard.gestureLost',
                default: 'The browser blocked the connection request. Click "Connect board" again.',
                description: 'Shown when the browser rejects the port request for lacking a user gesture'
            });
        }
        return formatMessage({
            id: 'piboard.connectionFailed',
            default: 'Could not connect to the board. Check the cable and close any other program using the port.',
            description: 'Shown when connecting fails'
        });
    }

    isBoardConnected () {
        return this.isConnected;
    }

    // ── Saídas ──────────────────────────────────────────────────────────────

    setPin (args) {
        const pin = resolvePin(args.PIN);
        if (isNaN(pin)) return;
        return this.board.setDigital(pin, args.STATE === 'HIGH');
    }

    setPwm (args) {
        const pin = resolvePin(args.PIN);
        if (isNaN(pin)) return;
        return this.board.setPwm(pin, Number(args.VALUE));
    }

    setTrafficLight (args) {
        const pin = TRAFFIC_LIGHT_PINS[args.COLOR];
        if (typeof pin === 'undefined') return;
        return this.board.setDigital(pin, args.STATE === 'HIGH');
    }

    moveServo (args) {
        const pin = resolvePin(args.PIN);
        if (isNaN(pin)) return;
        return this.board.setServo(pin, Number(args.DEGREE));
    }

    // ── Entradas ────────────────────────────────────────────────────────────

    readDigital (args) {
        const pin = resolvePin(args.PIN);
        if (isNaN(pin)) return false;
        return this.board.getDigital(pin);
    }

    readAnalog (args) {
        return this.board.getAnalog(args.PIN);
    }

    isButtonPressed () {
        // O botão é ativo em nível baixo: com pull-up, pressionado = LOW.
        this.board.setPullup(BOARD_BUTTON_PIN);

        // Mas "ainda não sei" também vale zero no espelho local, e invertido
        // vira "pressionado". Era isso que fazia o botão aparecer apertado
        // sozinho no primeiro quadro depois de conectar: o pull-up e o pedido
        // de relatório acabaram de entrar na fila, a placa ainda não respondeu,
        // e a inversão transformava o silêncio em toque. Enquanto não houver
        // leitura de verdade, o botão está solto.
        if (!this.board.isDigitalKnown(BOARD_BUTTON_PIN)) return false;

        return !this.board.getDigital(BOARD_BUTTON_PIN);
    }

    async readUltrasonic (args) {
        const trig = resolvePin(args.TRIG);
        const echo = resolvePin(args.ECHO);
        if (isNaN(trig) || isNaN(echo)) return 0;
        const cm = await this.board.getUltrasonic(trig, echo);
        return args.UNIT === 'IN' ? Math.round((cm / 2.54) * 10) / 10 : cm;
    }

    // ── Motores ─────────────────────────────────────────────────────────────

    async runMotor (args) {
        const pins = MOTOR_PINS[args.MOTOR];
        if (!pins) return;
        const [forward, backward] = pins;
        if (args.DIRECTION === 'CW') {
            await this.board.setDigital(forward, true);
            await this.board.setDigital(backward, false);
        } else {
            await this.board.setDigital(forward, false);
            await this.board.setDigital(backward, true);
        }
    }

    async runMotorAtSpeed (args) {
        const pins = MOTOR_PINS[args.MOTOR];
        if (!pins) return;
        const [forward, backward] = pins;
        const speed = Math.max(0, Math.min(100, Number(args.SPEED) || 0));
        // Abaixo de ~40% de PWM o motor não vence o atrito estático, então a
        // faixa 1-100 é mapeada para 102-255 (e 0 continua sendo parado).
        const pwm = speed === 0 ? 0 : Math.round(102 + ((speed / 100) * 153));

        if (args.DIRECTION === 'CW') {
            await this.board.setDigital(backward, false);
            await this.board.setPwm(forward, pwm);
        } else {
            await this.board.setDigital(forward, false);
            await this.board.setPwm(backward, pwm);
        }
    }

    async stopMotor (args) {
        const motors = args.MOTOR === 'MOTOR_ALL' ?
            ['MOTOR_A', 'MOTOR_B'] :
            [args.MOTOR];
        for (const motor of motors) {
            const pins = MOTOR_PINS[motor];
            if (!pins) continue;
            for (const pin of pins) {
                await this.board.setDigital(pin, false);
            }
        }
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

export default PiBoardExtension;
