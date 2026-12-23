/**
 * Extensão Upload Mode — categoria Saída
 * Blocos: set_digital_pin_pt, set_pwm_pin_pt, motor_control, motor_control_pwm, motor_stop_ab
 *
 * Pinos e motores dependem da placa escolhida (ver active-board.js): a ponte H
 * dos motores é hardware da PiBoard, então numa Uno/Nano/ESP32 pelada esses
 * três blocos saem da paleta.
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import {getActivePins, getActiveFeatures} from './active-board';
import uiText from '../ui-text';

const EXTENSION_ID = 'uploadOutput';

class UploadOutputExtension {
    constructor (runtime) {
        this.runtime = runtime;
    }

    getInfo () {
        const pins = getActivePins();
        const features = getActiveFeatures();
        return {
            id: EXTENSION_ID,
            name: formatMessage({
                id: 'uploadMode.output.name',
                default: 'Saída',
                description: 'Nome da categoria Saída'
            }),
            color1: '#4C97FF',
            color2: '#3373CC',
            color3: '#2E5A9E',
            blocks: [
                {
                    opcode: 'set_digital_pin_pt',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'uploadMode.output.setDigitalPin',
                        default: 'coloque o pino [PIN] em nivel [STATE]'
                    }),
                    arguments: {
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'digitalPinsWithAnalog',
                            defaultValue: pins.defaults.digitalOut
                        },
                        STATE: {
                            type: ArgumentType.STRING,
                            menu: 'digitalState',
                            defaultValue: 'HIGH'
                        }
                    }
                },
                {
                    opcode: 'set_pwm_pin_pt',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'uploadMode.output.setPwmPin',
                        default: 'coloque o pino PWM [PIN] em [VALUE]'
                    }),
                    arguments: {
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'pwmPins',
                            defaultValue: pins.defaults.pwm
                        },
                        VALUE: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 128
                        }
                    }
                },
                // Separador some junto com os motores, pra não sobrar uma
                // linha divisória no fim da categoria.
                ...(features.motors ? ['---'] : []),
                {
                    opcode: 'motor_control',
                    blockType: BlockType.COMMAND,
                    hideFromPalette: !features.motors,
                    text: formatMessage({
                        id: 'uploadMode.output.motorControl',
                        default: 'Acionar motor [MOTOR] no sentido [DIRECAO]'
                    }),
                    arguments: {
                        MOTOR: {
                            type: ArgumentType.STRING,
                            menu: 'motorMenu',
                            defaultValue: 'MOTOR_A'
                        },
                        DIRECAO: {
                            type: ArgumentType.STRING,
                            menu: 'direcaoMenu',
                            defaultValue: 'HORARIO'
                        }
                    }
                },
                {
                    opcode: 'motor_control_pwm',
                    blockType: BlockType.COMMAND,
                    hideFromPalette: !features.motors,
                    text: formatMessage({
                        id: 'uploadMode.output.motorControlPwm',
                        default: 'Acionar motor [MOTOR] no sentido [DIRECAO] com velocidade [VELOCIDADE]'
                    }),
                    arguments: {
                        MOTOR: {
                            type: ArgumentType.STRING,
                            menu: 'motorMenu',
                            defaultValue: 'MOTOR_A'
                        },
                        DIRECAO: {
                            type: ArgumentType.STRING,
                            menu: 'direcaoMenu',
                            defaultValue: 'HORARIO'
                        },
                        VELOCIDADE: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 200
                        }
                    }
                },
                {
                    opcode: 'motor_stop_ab',
                    blockType: BlockType.COMMAND,
                    hideFromPalette: !features.motors,
                    text: formatMessage({
                        id: 'uploadMode.output.motorStop',
                        default: 'Desligar motor [MOTOR]'
                    }),
                    arguments: {
                        MOTOR: {
                            type: ArgumentType.STRING,
                            menu: 'motorStopMenu',
                            defaultValue: 'MOTOR_A'
                        }
                    }
                }
            ],
            menus: {
                digitalPinsWithAnalog: {
                    acceptReporters: false,
                    items: pins.digitalOut
                },
                pwmPins: {
                    acceptReporters: false,
                    items: pins.pwm
                },
                digitalState: {
                    acceptReporters: false,
                    items: [
                        {text: uiText('alto'), value: 'HIGH'},
                        {text: uiText('baixo'), value: 'LOW'}
                    ]
                },
                motorMenu: {
                    acceptReporters: false,
                    items: [
                        {text: 'A', value: 'MOTOR_A'},
                        {text: 'B', value: 'MOTOR_B'}
                    ]
                },
                direcaoMenu: {
                    acceptReporters: false,
                    items: [
                        {text: '↻', value: 'HORARIO'},
                        {text: '↺', value: 'ANTIHORARIO'}
                    ]
                },
                motorStopMenu: {
                    acceptReporters: false,
                    items: [
                        {text: 'A', value: 'MOTOR_A'},
                        {text: 'B', value: 'MOTOR_B'},
                        {text: uiText('A e B'), value: 'MOTOR_AB'}
                    ]
                }
            }
        };
    }

    // stubs — execução real não é o objetivo agora (gerador C++ no futuro)
    set_digital_pin_pt () {}
    set_pwm_pin_pt () {}
    motor_control () {}
    motor_control_pwm () {}
    motor_stop_ab () {}
}

export default UploadOutputExtension;
