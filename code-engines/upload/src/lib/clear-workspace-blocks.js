/**
 * Apaga todo o conteúdo dos blocos do alvo em edição, ao trocar para o modo
 * texto (ver reducers/editor-mode.js). Os hats `setup_block`/`loop_block`
 * são mantidos vazios — são a âncora fixa do projeto (ver protected-blocks.js) —
 * só o que está conectado dentro deles, e qualquer bloco solto no topo, é
 * removido.
 *
 * `Blocks.prototype.deleteBlock` já é recursivo (remove `.next` e os blocos
 * dos `inputs`/shadows encadeados), então basta apagar a cabeça de cada
 * cadeia. Depois de mexer direto em `target.blocks`, `vm.emitWorkspaceUpdate()`
 * é o que avisa `containers/blocks.jsx` para redesenhar o workspace do XML
 * atualizado (mesmo mecanismo usado ao trocar de sprite).
 */
const PROTECTED_OPCODES = ['uploadControl_setup_block', 'uploadControl_loop_block'];

export const clearWorkspaceBlocks = function (vm) {
    const target = vm.editingTarget;
    if (!target || !target.blocks) return;

    const blocks = target.blocks;
    const topBlockIds = blocks.getScripts().slice();

    for (const id of topBlockIds) {
        const block = blocks.getBlock(id);
        if (!block) continue;

        if (PROTECTED_OPCODES.includes(block.opcode)) {
            if (block.next) {
                blocks.deleteBlock(block.next);
                block.next = null;
            }
        } else {
            blocks.deleteBlock(id);
        }
    }

    vm.emitWorkspaceUpdate();
};
