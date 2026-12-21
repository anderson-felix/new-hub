/**
 * Extensão Upload Mode — categoria Controle
 * Blocos: wait_block, if_block, if_else_block, repeat_block, while_block,
 *         forever_block, setup_block (hat), loop_block (hat)
 *
 * setup_block e loop_block são BlockType.HAT — existem como âncora visual
 * para o gerador C++ futuro, nunca disparam de verdade na VM.
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';

const EXTENSION_ID = 'uploadControl';

class UploadControlExtension {
    constructor (runtime) {
        this.runtime = runtime;
    }

    getInfo () {
        return {
            id: EXTENSION_ID,
            name: formatMessage({
                id: 'uploadMode.control.name',
                default: 'Controle',
                description: 'Nome da categoria Controle'
            }),
            color1: '#FFBF00',
            color2: '#CC9900',
            color3: '#997300',
            blocks: [
                // ── Estrutura (setup/loop) ───────────────────────────────────
                {
                    opcode: 'setup_block',
                    blockType: BlockType.HAT,
                    isEdgeActivated: false,
                    text: formatMessage({
                        id: 'uploadMode.control.setup',
                        default: 'setup⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀'
                    }),
                    arguments: {},
                    // setup já vem fixo no workspace do projeto padrão — não deve
                    // ser arrastável da paleta (só pode existir um por projeto).
                    hideFromPalette: true
                },
                {
                    opcode: 'loop_block',
                    blockType: BlockType.HAT,
                    isEdgeActivated: false,
                    text: formatMessage({
                        id: 'uploadMode.control.loop',
                        default: 'loop⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀'
                    }),
                    arguments: {},
                    hideFromPalette: true
                },
                // ── Controle de fluxo ────────────────────────────────────────
                {
                    opcode: 'wait_block',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'uploadMode.control.wait',
                        default: 'espere [TIME] ms'
                    }),
                    arguments: {
                        TIME: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 1000
                        }
                    }
                },
                {
                    opcode: 'if_block',
                    blockType: BlockType.CONDITIONAL,
                    text: formatMessage({
                        id: 'uploadMode.control.if',
                        default: 'se [CONDITION] entao'
                    }),
                    branchCount: 1,
                    arguments: {
                        CONDITION: {
                            type: ArgumentType.BOOLEAN
                        }
                    }
                },
                {
                    opcode: 'if_else_block',
                    blockType: BlockType.CONDITIONAL,
                    text: formatMessage({
                        id: 'uploadMode.control.ifElse',
                        default: 'se [CONDITION] entao'
                    }),
                    branchCount: 2,
                    arguments: {
                        CONDITION: {
                            type: ArgumentType.BOOLEAN
                        }
                    }
                },
                {
                    opcode: 'repeat_block',
                    blockType: BlockType.LOOP,
                    text: formatMessage({
                        id: 'uploadMode.control.repeat',
                        default: 'repita [TIMES] vezes'
                    }),
                    arguments: {
                        TIMES: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 10
                        }
                    }
                },
                {
                    opcode: 'while_block',
                    blockType: BlockType.LOOP,
                    text: formatMessage({
                        id: 'uploadMode.control.while',
                        default: 'enquanto [CONDITION]'
                    }),
                    arguments: {
                        CONDITION: {
                            type: ArgumentType.BOOLEAN
                        }
                    }
                },
                {
                    opcode: 'forever_block',
                    blockType: BlockType.LOOP,
                    text: formatMessage({
                        id: 'uploadMode.control.forever',
                        default: 'para sempre'
                    }),
                    arguments: {}
                }
            ],
            menus: {}
        };
    }

    // stubs — controle gerado como C++, não executado na VM
    setup_block () {}
    loop_block () {}
    wait_block () {}
    if_block () {}
    if_else_block () {}
    repeat_block () {}
    while_block () {}
    forever_block () {}
}

export default UploadControlExtension;
