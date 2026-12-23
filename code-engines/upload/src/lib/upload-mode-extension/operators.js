/**
 * Extensão Upload Mode — categoria Operadores
 * Blocos: math_arithmetic, logic_compare, logic_operation, logic_negate,
 *         math_map, math_number_slider, math_angle, logic_boolean
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import uiText from '../ui-text';

const EXTENSION_ID = 'uploadOperators';

class UploadOperatorsExtension {
    constructor (runtime) {
        this.runtime = runtime;
    }

    getInfo () {
        return {
            id: EXTENSION_ID,
            name: formatMessage({
                id: 'uploadMode.operators.name',
                default: 'Operadores',
                description: 'Nome da categoria Operadores'
            }),
            color1: '#59C059',
            color2: '#389438',
            color3: '#2C7A2C',
            blocks: [
                {
                    opcode: 'math_arithmetic',
                    blockType: BlockType.REPORTER,
                    disableMonitor: true,
                    text: '[A] [OP] [B]',
                    arguments: {
                        A: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 0
                        },
                        OP: {
                            type: ArgumentType.STRING,
                            menu: 'mathOp',
                            defaultValue: 'ADD'
                        },
                        B: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 0
                        }
                    }
                },
                {
                    opcode: 'logic_compare',
                    blockType: BlockType.BOOLEAN,
                    disableMonitor: true,
                    text: '[A] [OP] [B]',
                    arguments: {
                        A: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 0
                        },
                        OP: {
                            type: ArgumentType.STRING,
                            menu: 'compareOp',
                            defaultValue: 'EQ'
                        },
                        B: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 0
                        }
                    }
                },
                {
                    opcode: 'logic_operation',
                    blockType: BlockType.BOOLEAN,
                    disableMonitor: true,
                    text: '[A] [OP] [B]',
                    arguments: {
                        A: {
                            type: ArgumentType.BOOLEAN
                        },
                        OP: {
                            type: ArgumentType.STRING,
                            menu: 'logicOp',
                            defaultValue: 'AND'
                        },
                        B: {
                            type: ArgumentType.BOOLEAN
                        }
                    }
                },
                {
                    opcode: 'logic_negate',
                    blockType: BlockType.BOOLEAN,
                    disableMonitor: true,
                    text: formatMessage({
                        id: 'uploadMode.operators.not',
                        default: 'nao [OPERAND]'
                    }),
                    arguments: {
                        OPERAND: {
                            type: ArgumentType.BOOLEAN
                        }
                    }
                },
                '---',
                {
                    opcode: 'math_map',
                    blockType: BlockType.REPORTER,
                    disableMonitor: true,
                    text: formatMessage({
                        id: 'uploadMode.operators.map',
                        default: 'map [VALUE] de ( [FROM_LOW] a [FROM_HIGH] ) para ( [TO_LOW] a [TO_HIGH] )'
                    }),
                    arguments: {
                        VALUE: {type: ArgumentType.NUMBER, defaultValue: 0},
                        FROM_LOW: {type: ArgumentType.NUMBER, defaultValue: 0},
                        FROM_HIGH: {type: ArgumentType.NUMBER, defaultValue: 1023},
                        TO_LOW: {type: ArgumentType.NUMBER, defaultValue: 0},
                        TO_HIGH: {type: ArgumentType.NUMBER, defaultValue: 255}
                    }
                },
                // Dois "números soltos" herdados do Blockly: um reporter que
                // só devolve o número digitado nele, e o mesmo com um "°"
                // grudado. Não fazem nada que a caixinha de número do próprio
                // bloco já não faça, e ocupavam a paleta - ficam escondidos
                // (hideFromPalette) em vez de removidos, pra não quebrar
                // projeto que já os tenha montado.
                {
                    opcode: 'math_number_slider',
                    blockType: BlockType.REPORTER,
                    hideFromPalette: true,
                    disableMonitor: true,
                    text: '[NUM]',
                    arguments: {
                        NUM: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 128
                        }
                    }
                },
                {
                    opcode: 'math_angle',
                    blockType: BlockType.REPORTER,
                    hideFromPalette: true,
                    disableMonitor: true,
                    text: '[NUM]°',
                    arguments: {
                        NUM: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 90
                        }
                    }
                },
                {
                    opcode: 'logic_boolean',
                    blockType: BlockType.BOOLEAN,
                    disableMonitor: true,
                    text: '[BOOL]',
                    arguments: {
                        BOOL: {
                            type: ArgumentType.STRING,
                            menu: 'boolMenu',
                            defaultValue: 'TRUE'
                        }
                    }
                }
            ],
            menus: {
                mathOp: {
                    acceptReporters: false,
                    items: [
                        {text: '+', value: 'ADD'},
                        {text: '-', value: 'MINUS'},
                        {text: '×', value: 'MULTIPLY'},
                        {text: '÷', value: 'DIVIDE'},
                        {text: '^', value: 'POWER'}
                    ]
                },
                compareOp: {
                    acceptReporters: false,
                    items: [
                        {text: '=', value: 'EQ'},
                        {text: '≠', value: 'NEQ'},
                        {text: '<', value: 'LT'},
                        {text: '≤', value: 'LTE'},
                        {text: '>', value: 'GT'},
                        {text: '≥', value: 'GTE'}
                    ]
                },
                logicOp: {
                    acceptReporters: false,
                    items: [
                        {text: uiText('e'), value: 'AND'},
                        {text: uiText('ou'), value: 'OR'}
                    ]
                },
                boolMenu: {
                    acceptReporters: false,
                    items: [
                        {text: uiText('verdadeiro'), value: 'TRUE'},
                        {text: uiText('falso'), value: 'FALSE'}
                    ]
                }
            }
        };
    }

    // stubs
    math_arithmetic (args) {
        const a = parseFloat(args.A) || 0;
        const b = parseFloat(args.B) || 0;
        switch (args.OP) {
        case 'ADD': return a + b;
        case 'MINUS': return a - b;
        case 'MULTIPLY': return a * b;
        case 'DIVIDE': return b !== 0 ? a / b : 0;
        case 'POWER': return Math.pow(a, b);
        default: return 0;
        }
    }
    logic_compare (args) {
        const a = parseFloat(args.A) || 0;
        const b = parseFloat(args.B) || 0;
        switch (args.OP) {
        case 'EQ': return a === b;
        case 'NEQ': return a !== b;
        case 'LT': return a < b;
        case 'LTE': return a <= b;
        case 'GT': return a > b;
        case 'GTE': return a >= b;
        default: return false;
        }
    }
    logic_operation (args) {
        return args.OP === 'AND' ? (args.A && args.B) : (args.A || args.B);
    }
    logic_negate (args) { return !args.OPERAND; }
    math_map (args) {
        const v = parseFloat(args.VALUE) || 0;
        const fl = parseFloat(args.FROM_LOW) || 0;
        const fh = parseFloat(args.FROM_HIGH) || 1;
        const tl = parseFloat(args.TO_LOW) || 0;
        const th = parseFloat(args.TO_HIGH) || 1;
        return (v - fl) * (th - tl) / (fh - fl) + tl;
    }
    math_number_slider (args) { return parseFloat(args.NUM) || 0; }
    math_angle (args) { return parseFloat(args.NUM) || 0; }
    logic_boolean (args) { return args.BOOL === 'TRUE'; }
}

export default UploadOperatorsExtension;
