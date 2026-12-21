/**
 * Extensão Upload Mode — categoria Variáveis
 *
 * Spike técnico implementado: variáveis dinâmicas via API nativa do scratch-vm.
 *
 * Não existe ArgumentType.VARIABLE no scratch-vm — usamos menus dinâmicos
 * que lêem target.variables em tempo real, + BlockType.BUTTON para criação.
 *
 * Blocos: variables_get (reporter), variables_set (command), math_change (command)
 * Botão: "Criar uma variável" → cria Variable.SCALAR_TYPE na VM
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import Variable from 'scratch-vm/src/engine/variable';

const EXTENSION_ID = 'uploadVariables';

class UploadVariablesExtension {
    constructor (runtime) {
        this.runtime = runtime;
    }

    /**
     * Retorna lista de variáveis escalares do target ativo.
     * É chamado pelo scratch-vm toda vez que a toolbox precisa ser atualizada.
     */
    _getScalarVarItems () {
        const target = this.runtime.getEditingTarget() || this.runtime.targets[0];
        if (!target) return [{text: '-', value: ''}];
        const vars = Object.values(target.variables)
            .filter(v => v.type === Variable.SCALAR_TYPE);
        if (vars.length === 0) return [{text: '-', value: ''}];
        return vars.map(v => ({text: v.name, value: v.id}));
    }

    /**
     * Cria uma nova variável escalar no target ativo e atualiza a toolbox.
     */
    _createVariable () {
        // eslint-disable-next-line no-alert
        const name = window.prompt(formatMessage({
            id: 'uploadMode.variables.newVarPrompt',
            default: 'Nome da nova variável:'
        }));
        if (!name || !name.trim()) return;
        const target = this.runtime.getEditingTarget() || this.runtime.targets[0];
        if (!target) return;
        const id = `var_${Date.now()}`;
        target.createVariable(id, name.trim(), Variable.SCALAR_TYPE);
        this.runtime.requestToolboxExtensionsUpdate();
    }

    getInfo () {
        return {
            id: EXTENSION_ID,
            name: formatMessage({
                id: 'uploadMode.variables.name',
                default: 'Variáveis',
                description: 'Nome da categoria Variáveis'
            }),
            color1: '#FF8C1A',
            color2: '#CC7015',
            color3: '#99540F',
            blocks: [
                {
                    opcode: 'createVariable',
                    blockType: BlockType.BUTTON,
                    text: formatMessage({
                        id: 'uploadMode.variables.create',
                        default: 'Criar uma variável'
                    })
                },
                {
                    opcode: 'variables_get',
                    blockType: BlockType.REPORTER,
                    text: '[VAR]',
                    arguments: {
                        VAR: {
                            type: ArgumentType.STRING,
                            menu: 'scalarVarMenu',
                            defaultValue: ''
                        }
                    }
                },
                {
                    opcode: 'variables_set',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'uploadMode.variables.set',
                        default: 'definir [VAR] como [VALUE]'
                    }),
                    arguments: {
                        VAR: {
                            type: ArgumentType.STRING,
                            menu: 'scalarVarMenu',
                            defaultValue: ''
                        },
                        VALUE: {
                            type: ArgumentType.STRING,
                            defaultValue: '0'
                        }
                    }
                },
                {
                    opcode: 'math_change',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({
                        id: 'uploadMode.variables.change',
                        default: 'mudar [VAR] por [DELTA]'
                    }),
                    arguments: {
                        VAR: {
                            type: ArgumentType.STRING,
                            menu: 'scalarVarMenu',
                            defaultValue: ''
                        },
                        DELTA: {
                            type: ArgumentType.NUMBER,
                            defaultValue: 1
                        }
                    }
                }
            ],
            menus: {
                scalarVarMenu: {
                    acceptReporters: false,
                    // Nome da função → scratch-vm chama this['_getScalarVarItems']()
                    items: '_getScalarVarItems'
                }
            }
        };
    }

    // Botão não é opcode, mas o scratch-vm chama o método pelo mesmo nome
    createVariable () {
        this._createVariable();
    }

    variables_get (args) {
        const target = this.runtime.getEditingTarget() || this.runtime.targets[0];
        if (!target || !args.VAR) return '';
        const v = target.variables[args.VAR];
        return v ? v.value : '';
    }

    variables_set (args) {
        const target = this.runtime.getEditingTarget() || this.runtime.targets[0];
        if (!target || !args.VAR) return;
        const v = target.variables[args.VAR];
        if (v) v.value = args.VALUE;
    }

    math_change (args) {
        const target = this.runtime.getEditingTarget() || this.runtime.targets[0];
        if (!target || !args.VAR) return;
        const v = target.variables[args.VAR];
        if (v) v.value = (parseFloat(v.value) || 0) + (parseFloat(args.DELTA) || 0);
    }
}

export default UploadVariablesExtension;
