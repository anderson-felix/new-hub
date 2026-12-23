/**
 * Extensão Upload Mode — categoria Sensores
 * Blocos: board_ultrasonic_read, board_ldr_read, board_button_read
 *
 * O ultrassônico é um módulo externo e vale em qualquer placa; o LDR e o botão
 * são componentes soldados na PiBoard, em pinos fixos - numa Uno/Nano/ESP32
 * pelada eles não existem e saem da paleta (ver active-board.js).
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import {getActivePins, getActiveFeatures} from './active-board';
import uiText from '../ui-text';

const EXTENSION_ID = 'uploadSensors';

class UploadSensorsExtension {
    constructor (runtime) {
        this.runtime = runtime;
    }

    getInfo () {
        const pins = getActivePins();
        const features = getActiveFeatures();
        return {
            id: EXTENSION_ID,
            name: formatMessage({
                id: 'uploadMode.sensors.name',
                default: 'Sensores',
                description: 'Nome da categoria Sensores'
            }),
            color1: '#00e5ff',
            color2: '#00B8CC',
            color3: '#008FA0',
            blocks: [
                {
                    opcode: 'board_ultrasonic_read',
                    blockType: BlockType.REPORTER,
                    disableMonitor: true,
                    text: formatMessage({
                        id: 'uploadMode.sensors.ultrasonicRead',
                        default: 'Ultrassonico com disparo [TRIG] e eco [ECHO] em [UNIT]'
                    }),
                    arguments: {
                        TRIG: {
                            type: ArgumentType.STRING,
                            // Trigger é saída (a placa dispara o pulso), echo é
                            // entrada - por isso os dois menus diferentes.
                            menu: 'outputPins',
                            defaultValue: pins.defaults.trig
                        },
                        ECHO: {
                            type: ArgumentType.STRING,
                            menu: 'inputPins',
                            defaultValue: pins.defaults.echo
                        },
                        UNIT: {
                            type: ArgumentType.STRING,
                            menu: 'distanceUnit',
                            defaultValue: 'CM'
                        }
                    }
                },
                {
                    opcode: 'board_ldr_read',
                    blockType: BlockType.REPORTER,
                    hideFromPalette: !features.ldr,
                    disableMonitor: true,
                    text: formatMessage({
                        id: 'uploadMode.sensors.ldrRead',
                        default: 'luminosidade do ldr'
                    }),
                    arguments: {}
                },
                {
                    opcode: 'board_button_read',
                    blockType: BlockType.BOOLEAN,
                    hideFromPalette: !features.boardButton,
                    disableMonitor: true,
                    text: formatMessage({
                        id: 'uploadMode.sensors.buttonRead',
                        default: 'botao da placa pressionado'
                    }),
                    arguments: {}
                }
            ],
            menus: {
                outputPins: {
                    acceptReporters: false,
                    items: pins.actuator
                },
                inputPins: {
                    acceptReporters: false,
                    items: pins.digitalIn
                },
                distanceUnit: {
                    acceptReporters: false,
                    items: [
                        {text: 'cm', value: 'CM'},
                        {text: uiText('pol'), value: 'IN'}
                    ]
                }
            }
        };
    }

    // stubs
    board_ultrasonic_read () { return 0; }
    board_ldr_read () { return 0; }
    board_button_read () { return false; }
}

export default UploadSensorsExtension;
