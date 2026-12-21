/**
 * Extensão Upload Mode — categoria Atuadores
 * Blocos: play_tone_block, board_play_note, board_servo_move
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import {getActivePins} from './active-board';

const EXTENSION_ID = 'uploadActuators';

const NOTES = [
    {text: 'C (Dó)', value: '262'},
    {text: 'C# (Dó#)', value: '277'},
    {text: 'D (Ré)', value: '294'},
    {text: 'D# (Ré#)', value: '311'},
    {text: 'E (Mi)', value: '330'},
    {text: 'F (Fá)', value: '349'},
    {text: 'F# (Fá#)', value: '370'},
    {text: 'G (Sol)', value: '392'},
    {text: 'G# (Sol#)', value: '415'},
    {text: 'A (Lá)', value: '440'},
    {text: 'A# (Lá#)', value: '466'},
    {text: 'B (Si)', value: '494'}
];

class UploadActuatorsExtension {
    constructor (runtime) {
        this.runtime = runtime;
    }

    getInfo () {
        const pins = getActivePins();
        return {
            id: EXTENSION_ID,
            name: formatMessage({
                id: 'uploadMode.actuators.name',
                default: 'Atuadores',
                description: 'Nome da categoria Atuadores'
            }),
            color1: '#FF6680',
            color2: '#CC4D66',
            color3: '#99364D',
            blocks: [
                {
                    opcode: 'play_tone_block',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'uploadMode.actuators.playTone',
                        default: 'tocar pino [PIN] com frequencia de [FREQUENCY] Hz por [DURATION] ms'
                    }),
                    arguments: {
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'pins',
                            defaultValue: pins.defaults.tone
                        },
                        FREQUENCY: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 440
                        },
                        DURATION: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 500
                        }
                    }
                },
                {
                    opcode: 'board_play_note',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'uploadMode.actuators.playNote',
                        default: 'tocar pino [PIN] com a nota [NOTE] por [DURATION] ms'
                    }),
                    arguments: {
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'pins',
                            defaultValue: pins.defaults.tone
                        },
                        NOTE: {
                            type: ArgumentType.STRING,
                            menu: 'notes',
                            defaultValue: '440'
                        },
                        DURATION: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 500
                        }
                    }
                },
                {
                    opcode: 'board_servo_move',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'uploadMode.actuators.servoMove',
                        default: 'mover servo no pino [PIN] para [DEGREE]'
                    }),
                    arguments: {
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'pins',
                            defaultValue: pins.defaults.servo
                        },
                        DEGREE: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 90
                        }
                    }
                }
            ],
            menus: {
                pins: {
                    acceptReporters: false,
                    items: pins.actuator
                },
                notes: {
                    acceptReporters: false,
                    items: NOTES
                }
            }
        };
    }

    // stubs
    play_tone_block () {}
    board_play_note () {}
    board_servo_move () {}
}

export default UploadActuatorsExtension;
