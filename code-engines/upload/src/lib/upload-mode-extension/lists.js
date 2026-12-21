/**
 * Extensão Upload Mode — categoria Listas
 *
 * Mesmo padrão do spike de variáveis: menus dinâmicos lêem target.variables
 * filtrados por Variable.LIST_TYPE ("list").
 *
 * Blocos: data_listcontents, data_addtolist, data_deleteoflist,
 *         data_deletealloflist, data_insertatlist, data_replaceitemoflist,
 *         data_itemoflist, data_itemnumoflist, data_lengthoflist,
 *         data_listcontainsitem
 * Botão: "Criar uma lista"
 */

import formatMessage from 'format-message';
import BlockType from 'scratch-vm/src/extension-support/block-type';
import ArgumentType from 'scratch-vm/src/extension-support/argument-type';
import Variable from 'scratch-vm/src/engine/variable';

const EXTENSION_ID = 'uploadLists';

class UploadListsExtension {
    constructor (runtime) {
        this.runtime = runtime;
    }

    _getListItems () {
        const target = this.runtime.getEditingTarget() || this.runtime.targets[0];
        if (!target) return [{text: '-', value: ''}];
        const lists = Object.values(target.variables)
            .filter(v => v.type === Variable.LIST_TYPE);
        if (lists.length === 0) return [{text: '-', value: ''}];
        return lists.map(v => ({text: v.name, value: v.id}));
    }

    _createList () {
        // eslint-disable-next-line no-alert
        const name = window.prompt(formatMessage({
            id: 'uploadMode.lists.newListPrompt',
            default: 'Nome da nova lista:'
        }));
        if (!name || !name.trim()) return;
        const target = this.runtime.getEditingTarget() || this.runtime.targets[0];
        if (!target) return;
        const id = `list_${Date.now()}`;
        target.createVariable(id, name.trim(), Variable.LIST_TYPE);
        this.runtime.requestToolboxExtensionsUpdate();
    }

    _getList (target, id) {
        if (!target || !id) return null;
        const v = target.variables[id];
        return (v && v.type === Variable.LIST_TYPE) ? v : null;
    }

    getInfo () {
        return {
            id: EXTENSION_ID,
            name: formatMessage({
                id: 'uploadMode.lists.name',
                default: 'Listas',
                description: 'Nome da categoria Listas'
            }),
            color1: '#E6821E',
            color2: '#B86618',
            color3: '#8A4D12',
            blocks: [
                {
                    opcode: 'createList',
                    blockType: BlockType.BUTTON,
                    text: formatMessage({
                        id: 'uploadMode.lists.create',
                        default: 'Criar uma lista'
                    })
                },
                {
                    opcode: 'data_listcontents',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({id: 'uploadMode.lists.contents', default: 'conteudo de [LIST]'}),
                    arguments: {LIST: {type: ArgumentType.STRING, menu: 'listMenu', defaultValue: ''}}
                },
                {
                    opcode: 'data_addtolist',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({id: 'uploadMode.lists.add', default: 'adicionar [ITEM] à lista [LIST]'}),
                    arguments: {
                        ITEM: {type: ArgumentType.STRING, defaultValue: ''},
                        LIST: {type: ArgumentType.STRING, menu: 'listMenu', defaultValue: ''}
                    }
                },
                {
                    opcode: 'data_deleteoflist',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({id: 'uploadMode.lists.delete', default: 'apagar item [INDEX] de [LIST]'}),
                    arguments: {
                        INDEX: {type: ArgumentType.NUMBER, defaultValue: 1},
                        LIST: {type: ArgumentType.STRING, menu: 'listMenu', defaultValue: ''}
                    }
                },
                {
                    opcode: 'data_deletealloflist',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({id: 'uploadMode.lists.deleteAll', default: 'apagar todos de [LIST]'}),
                    arguments: {LIST: {type: ArgumentType.STRING, menu: 'listMenu', defaultValue: ''}}
                },
                {
                    opcode: 'data_insertatlist',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({id: 'uploadMode.lists.insert', default: 'inserir [ITEM] na posicao [INDEX] de [LIST]'}),
                    arguments: {
                        ITEM: {type: ArgumentType.STRING, defaultValue: ''},
                        INDEX: {type: ArgumentType.NUMBER, defaultValue: 1},
                        LIST: {type: ArgumentType.STRING, menu: 'listMenu', defaultValue: ''}
                    }
                },
                {
                    opcode: 'data_replaceitemoflist',
                    blockType: BlockType.COMMAND,
                    text: formatMessage({id: 'uploadMode.lists.replace', default: 'substituir item [INDEX] de [LIST] por [ITEM]'}),
                    arguments: {
                        INDEX: {type: ArgumentType.NUMBER, defaultValue: 1},
                        LIST: {type: ArgumentType.STRING, menu: 'listMenu', defaultValue: ''},
                        ITEM: {type: ArgumentType.STRING, defaultValue: ''}
                    }
                },
                {
                    opcode: 'data_itemoflist',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({id: 'uploadMode.lists.item', default: 'item [INDEX] de [LIST]'}),
                    arguments: {
                        INDEX: {type: ArgumentType.NUMBER, defaultValue: 1},
                        LIST: {type: ArgumentType.STRING, menu: 'listMenu', defaultValue: ''}
                    }
                },
                {
                    opcode: 'data_itemnumoflist',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({id: 'uploadMode.lists.itemNum', default: 'posicao de [ITEM] em [LIST]'}),
                    arguments: {
                        ITEM: {type: ArgumentType.STRING, defaultValue: ''},
                        LIST: {type: ArgumentType.STRING, menu: 'listMenu', defaultValue: ''}
                    }
                },
                {
                    opcode: 'data_lengthoflist',
                    blockType: BlockType.REPORTER,
                    text: formatMessage({id: 'uploadMode.lists.length', default: 'comprimento de [LIST]'}),
                    arguments: {LIST: {type: ArgumentType.STRING, menu: 'listMenu', defaultValue: ''}}
                },
                {
                    opcode: 'data_listcontainsitem',
                    blockType: BlockType.BOOLEAN,
                    text: formatMessage({id: 'uploadMode.lists.contains', default: '[LIST] contem [ITEM]?'}),
                    arguments: {
                        LIST: {type: ArgumentType.STRING, menu: 'listMenu', defaultValue: ''},
                        ITEM: {type: ArgumentType.STRING, defaultValue: ''}
                    }
                }
            ],
            menus: {
                listMenu: {
                    acceptReporters: false,
                    items: '_getListItems'
                }
            }
        };
    }

    createList () { this._createList(); }

    data_listcontents (args) {
        const t = this.runtime.getEditingTarget() || this.runtime.targets[0];
        const list = this._getList(t, args.LIST);
        return list ? list.value.join(' ') : '';
    }
    data_addtolist (args) {
        const t = this.runtime.getEditingTarget() || this.runtime.targets[0];
        const list = this._getList(t, args.LIST);
        if (list) list.value.push(args.ITEM);
    }
    data_deleteoflist (args) {
        const t = this.runtime.getEditingTarget() || this.runtime.targets[0];
        const list = this._getList(t, args.LIST);
        if (list) { const i = parseInt(args.INDEX, 10) - 1; if (i >= 0) list.value.splice(i, 1); }
    }
    data_deletealloflist (args) {
        const t = this.runtime.getEditingTarget() || this.runtime.targets[0];
        const list = this._getList(t, args.LIST);
        if (list) list.value = [];
    }
    data_insertatlist (args) {
        const t = this.runtime.getEditingTarget() || this.runtime.targets[0];
        const list = this._getList(t, args.LIST);
        if (list) { const i = parseInt(args.INDEX, 10) - 1; list.value.splice(Math.max(0, i), 0, args.ITEM); }
    }
    data_replaceitemoflist (args) {
        const t = this.runtime.getEditingTarget() || this.runtime.targets[0];
        const list = this._getList(t, args.LIST);
        if (list) { const i = parseInt(args.INDEX, 10) - 1; if (i >= 0 && i < list.value.length) list.value[i] = args.ITEM; }
    }
    data_itemoflist (args) {
        const t = this.runtime.getEditingTarget() || this.runtime.targets[0];
        const list = this._getList(t, args.LIST);
        if (!list) return '';
        const i = parseInt(args.INDEX, 10) - 1;
        return (i >= 0 && i < list.value.length) ? list.value[i] : '';
    }
    data_itemnumoflist (args) {
        const t = this.runtime.getEditingTarget() || this.runtime.targets[0];
        const list = this._getList(t, args.LIST);
        if (!list) return 0;
        const idx = list.value.indexOf(args.ITEM);
        return idx >= 0 ? idx + 1 : 0;
    }
    data_lengthoflist (args) {
        const t = this.runtime.getEditingTarget() || this.runtime.targets[0];
        const list = this._getList(t, args.LIST);
        return list ? list.value.length : 0;
    }
    data_listcontainsitem (args) {
        const t = this.runtime.getEditingTarget() || this.runtime.targets[0];
        const list = this._getList(t, args.LIST);
        return list ? list.value.includes(args.ITEM) : false;
    }
}

export default UploadListsExtension;
