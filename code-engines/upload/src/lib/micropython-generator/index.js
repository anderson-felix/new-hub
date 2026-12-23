/**
 * Gerador de código MicroPython (ESP32) do Upload Mode — ponto de entrada.
 * Ver core.js para a explicação de por que isto percorre `target.blocks` do
 * scratch-vm diretamente, igual ao cpp-generator (mesma árvore de blocos,
 * saída diferente).
 */
import {microPythonGenerator} from './core';

import './control';
import './operators';
import './io';
import './sensors';
import './serial';
import './actuators';
import './variables';
import './lists';
import './artbot';
import './ml-vision';
import uiText from '../ui-text';

const SETUP_OPCODE = 'uploadControl_setup_block';
const LOOP_OPCODE = 'uploadControl_loop_block';

/**
 * Gera o script .py completo a partir dos blocos do alvo em edição da VM.
 * @param {VirtualMachine} vm - instância de scratch-vm do editor.
 * @returns {string} código MicroPython gerado.
 */
export const generateMicroPythonCode = function (vm) {
    const target = (vm && vm.editingTarget) ||
        (vm && vm.runtime && vm.runtime.getTargetForStage());
    if (!target || !target.blocks) {
        throw new Error(uiText('Nenhum alvo com blocos disponível para gerar código.'));
    }

    microPythonGenerator.init(target.blocks);

    const topBlockIds = target.blocks.getScripts();
    let setupCode = '';
    let loopCode = '';

    for (const id of topBlockIds) {
        const block = microPythonGenerator.getBlock(id);
        if (!block) continue;
        if (block.opcode === SETUP_OPCODE) {
            setupCode += microPythonGenerator.stackToCode(block.next);
        } else if (block.opcode === LOOP_OPCODE) {
            loopCode += microPythonGenerator.stackToCode(block.next);
        }
    }

    return microPythonGenerator.finish(setupCode, loopCode);
};

export {microPythonGenerator};
