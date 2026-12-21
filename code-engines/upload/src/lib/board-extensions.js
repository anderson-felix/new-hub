/**
 * Extensões que só valem para algumas placas.
 *
 * A fonte da verdade é o `supportedFamilies` de cada extensão na biblioteca
 * (ver lib/libraries/extensions/index.jsx) - o mesmo campo que esconde a
 * extensão da biblioteca quando a placa não serve. Aqui é o outro lado do
 * problema: a pessoa ADICIONOU a extensão com uma placa compatível e depois
 * trocou de placa. Aí não basta esconder da biblioteca; a categoria já está na
 * paleta e os blocos já podem estar montados no projeto.
 */
import extensionLibraryContent from './libraries/extensions/index.jsx';
import {getBoardProfile} from './boards';

/**
 * Extensões já carregadas na VM que não funcionam na placa indicada.
 * @param {VirtualMachine} vm - instância de scratch-vm do editor.
 * @param {?string} boardId - id da placa (ver lib/boards.js).
 * @returns {object[]} entradas da biblioteca (com `extensionId` e `name`).
 */
export const getIncompatibleExtensions = function (vm, boardId) {
    if (!vm || !vm.extensionManager) return [];
    const family = getBoardProfile(boardId).family;
    return extensionLibraryContent.filter(extension => (
        extension.supportedFamilies &&
        !extension.supportedFamilies.includes(family) &&
        vm.extensionManager.isExtensionLoaded(extension.extensionId)
    ));
};

/**
 * Apaga do projeto todos os blocos de uma extensão, em todos os alvos.
 * @param {VirtualMachine} vm - instância de scratch-vm do editor.
 * @param {string} extensionId - id da extensão (prefixo dos opcodes).
 * @returns {void}
 */
const deleteExtensionBlocks = function (vm, extensionId) {
    const prefix = `${extensionId}_`;
    for (const target of vm.runtime.targets) {
        if (!target.blocks) continue;
        const blocks = target.blocks;
        // Cópia da lista antes de apagar: deleteBlock mexe no mesmo objeto
        // que estamos percorrendo (e leva junto os blocos encaixados).
        for (const id of Object.keys(blocks._blocks || {})) {
            const block = blocks.getBlock(id);
            if (block && block.opcode && block.opcode.startsWith(prefix)) {
                blocks.deleteBlock(id);
            }
        }
    }
    vm.emitWorkspaceUpdate();
};

/**
 * Tira a extensão da paleta e do projeto.
 *
 * O scratch-vm não tem "descarregar extensão": o que existe é o caminho de
 * ida (loadExtensionIdSync/addBuiltinExtension). Então a remoção é feita nas
 * duas estruturas que guardam o estado - a lista de categorias do runtime e o
 * mapa de extensões carregadas - e em seguida `refreshBlocks()` remonta a
 * paleta, que agora sai sem a categoria (ver containers/blocks.jsx).
 * @param {VirtualMachine} vm - instância de scratch-vm do editor.
 * @param {string} extensionId - id da extensão.
 * @returns {Promise} resolve quando a paleta tiver sido remontada.
 */
export const removeExtension = function (vm, extensionId) {
    deleteExtensionBlocks(vm, extensionId);

    const categoryIndex = vm.runtime._blockInfo.findIndex(category => category.id === extensionId);
    if (categoryIndex !== -1) vm.runtime._blockInfo.splice(categoryIndex, 1);
    vm.extensionManager._loadedExtensions.delete(extensionId);

    return vm.extensionManager.refreshBlocks();
};
