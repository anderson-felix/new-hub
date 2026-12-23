/**
 * Gerador de código C++ (Arduino) do Upload Mode — ponto de entrada.
 *
 * Ver core.js para a explicação de por que isto não usa a API de Block do
 * Blockly (como o gerador equivalente do hub-web): este editor roda sobre
 * scratch-vm, então percorremos `target.blocks` diretamente.
 */
import {cppGenerator} from './core';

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
 * Gera o sketch .ino completo a partir dos blocos do alvo em edição da VM.
 * @param {VirtualMachine} vm - instância de scratch-vm do editor.
 * @returns {string} código C++ (Arduino) gerado.
 */
export const generateCppCode = function (vm) {
    const target = (vm && vm.editingTarget) ||
        (vm && vm.runtime && vm.runtime.getTargetForStage());
    if (!target || !target.blocks) {
        throw new Error(uiText('Nenhum alvo com blocos disponível para gerar código.'));
    }

    cppGenerator.init(target.blocks);

    const topBlockIds = target.blocks.getScripts();
    let setupCode = '';
    let loopCode = '';

    for (const id of topBlockIds) {
        const block = cppGenerator.getBlock(id);
        if (!block) continue;
        if (block.opcode === SETUP_OPCODE) {
            setupCode += cppGenerator.stackToCode(block.next);
        } else if (block.opcode === LOOP_OPCODE) {
            loopCode += cppGenerator.stackToCode(block.next);
        }
    }

    return cppGenerator.finish(setupCode, loopCode);
};

export {cppGenerator};
