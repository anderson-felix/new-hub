/**
 * Extensão Upload Mode — categoria Entrada
 * Blocos: board_read_digital_pin, board_read_analog_pin, board_set_pullup
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import {getActivePins} from './active-board';

const EXTENSION_ID = 'uploadInput';

class UploadInputExtension {
    constructor (runtime) {
        this.runtime = runtime;
    }

    getInfo () {
        const pins = getActivePins();
        return {
            id: EXTENSION_ID,
            name: formatMessage({
                id: 'uploadMode.input.name',
                default: 'Entrada',
                description: 'Nome da categoria Entrada'
            }),
            color1: '#9966FF',
            color2: '#774DCB',
            color3: '#5E3AA0',
            blocks: [
                {
                    opcode: 'board_read_digital_pin',
                    blockType: BlockType.REPORTER,
                    disableMonitor: true,
                    text: formatMessage({
                        id: 'uploadMode.input.readDigitalPin',
                        default: 'leitura digital no pino [PIN]'
                    }),
                    arguments: {
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'digitalPins',
                            defaultValue: pins.defaults.digitalIn
                        }
                    }
                },
                {
                    opcode: 'board_read_analog_pin',
                    blockType: BlockType.REPORTER,
                    disableMonitor: true,
                    text: formatMessage({
                        id: 'uploadMode.input.readAnalogPin',
                        default: 'leitura analogica no pino [PIN]'
                    }),
                    arguments: {
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'analogPins',
                            defaultValue: pins.defaults.analog
                        }
                    }
                },
                {
                    opcode: 'board_set_pullup',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'uploadMode.input.setPullup',
                        default: 'ligar pullup no pino [PIN]'
                    }),
                    arguments: {
                        PIN: {
                            type: ArgumentType.STRING,
                            menu: 'digitalPinsWithAnalog',
                            defaultValue: pins.defaults.digitalIn
                        }
                    }
                }
            ],
            menus: {
                digitalPins: {
                    acceptReporters: false,
                    items: pins.digitalIn
                },
                // Pull-up é configuração de ENTRADA, mas no ESP32 os pinos
                // 34-39 (que só leem) não têm resistor interno - então aqui
                // vale a lista de pinos acionáveis, não a de leitura.
                digitalPinsWithAnalog: {
                    acceptReporters: false,
                    items: pins.digitalOut
                },
                analogPins: {
                    acceptReporters: false,
                    items: pins.analog
                }
            }
        };
    }

    // stubs — execução real no futuro via gerador C++
    board_read_digital_pin () { return 0; }
    board_read_analog_pin () { return 0; }
    board_set_pullup () {}
}

export default UploadInputExtension;
