/**
 * Extensão Upload Mode — categoria Serial
 * Blocos: board_serial_print
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import uiText from '../ui-text';

const EXTENSION_ID = 'uploadSerial';

class UploadSerialExtension {
    constructor (runtime) {
        this.runtime = runtime;
    }

    getInfo () {
        return {
            id: EXTENSION_ID,
            name: formatMessage({
                id: 'uploadMode.serial.name',
                default: 'Serial',
                description: 'Nome da categoria Serial'
            }),
            color1: '#D35400',
            color2: '#A84300',
            color3: '#7F3300',
            blocks: [
                {
                    opcode: 'board_serial_print',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'uploadMode.serial.print',
                        default: 'escrever [CONTENT] na porta serial'
                    }),
                    arguments: {
                        CONTENT: {
                            type: ArgumentType.STRING,
                            defaultValue: uiText('Olá')
                        }
                    }
                }
            ],
            menus: {}
        };
    }

    // stub
    board_serial_print () {}
}

export default UploadSerialExtension;
