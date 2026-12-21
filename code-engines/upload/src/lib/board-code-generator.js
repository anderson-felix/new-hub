/**
 * Escolhe qual gerador de código roda para o code preview, de acordo com a
 * placa escolhida no modal de conexão (ver reducers/selected-board.js):
 * PiBoard fala Arduino/C++, ESP32 fala MicroPython. Sem placa escolhida
 * ainda, cai no C++ (comportamento de antes de existir a escolha de placa).
 */
import {generateCppCode} from './cpp-generator';
import {generateMicroPythonCode} from './micropython-generator';
import PROTECTED_BLOCK_OPCODES from './protected-blocks';
import {isMicroPythonBoard} from './boards';

/**
 * Linguagem do modo bloco: é a placa que manda, não o usuário (ESP32 sempre
 * traduz os blocos pra MicroPython).
 * @param {?string} selectedBoard - id da placa escolhida (ver lib/boards.js).
 * @returns {('cpp'|'micropython')} linguagem padrão daquela placa.
 */
export const defaultLanguageFor = function (selectedBoard) {
    return isMicroPythonBoard(selectedBoard) ? 'micropython' : 'cpp';
};

/**
 * @param {VirtualMachine} vm - instância de scratch-vm do editor.
 * @param {?string} selectedBoard - id da placa escolhida (ver lib/boards.js) ou null.
 * @param {('cpp'|'micropython')} [language] - força a linguagem em vez de usar
 *   a padrão da placa. É o que o EDITOR DE TEXTO do ESP32 usa: lá a pessoa
 *   escolhe entre C++ e MicroPython (ver containers/text-code-editor.jsx), e
 *   sem isto a tradução dos blocos sairia sempre em MicroPython, mesmo com o
 *   editor em C++.
 * @returns {{code: string, language: ('cpp'|'micropython')}} código gerado e a linguagem dele.
 */
export const generateBoardCode = function (vm, selectedBoard, language) {
    if ((language || defaultLanguageFor(selectedBoard)) === 'micropython') {
        return {code: generateMicroPythonCode(vm), language: 'micropython'};
    }
    return {code: generateCppCode(vm), language: 'cpp'};
};

/**
 * Mesma resolução de alvo que generateCppCode/generateMicroPythonCode usam
 * internamente - serve pra quem quer decidir *antes* de gerar (ex.: usar um
 * template de boas-vindas mais completo em vez do esqueleto mínimo do
 * gerador quando não há nada pra traduzir - ver text-code-editor.jsx).
 * Os hats `setup_block`/`loop_block` VAZIOS não contam: eles são a âncora fixa
 * do projeto (ver protected-blocks.js) e sobrevivem até à limpeza que troca
 * pro modo texto (ver clear-workspace-blocks.js), então contá-los faria todo
 * projeto parecer "com blocos" e o editor de texto nunca mostraria o
 * esqueleto de boas-vindas - só o `void setup(){}` pelado do gerador.
 * @param {VirtualMachine} vm - instância de scratch-vm do editor.
 * @returns {boolean} `true` se o alvo em edição não tem nenhum bloco com conteúdo.
 */
export const hasNoBlocks = function (vm) {
    const target = (vm && vm.editingTarget) ||
        (vm && vm.runtime && vm.runtime.getTargetForStage());
    if (!target || !target.blocks) return true;
    return target.blocks.getScripts().every(id => {
        const block = target.blocks.getBlock(id);
        return !block || (PROTECTED_BLOCK_OPCODES.includes(block.opcode) && !block.next);
    });
};

// Editor de texto de verdade abrindo com só 5-6 linhas de código parece
// quebrado (área enorme em branco embaixo, sem número de linha nenhum ali).
// Completa com linhas vazias no final até essa quantidade pra sempre abrir
// com uma "cara cheia" de editor, tipo VS Code com um arquivo novo - as
// linhas em branco no final não afetam nem a compilação C++ nem o
// MicroPython. Não entra dentro de generateBoardCode: esse também alimenta o
// code preview (copiar/visualizar), onde o padding só poluiria o texto
// copiado - só quem popula o EDITOR de texto (fillIfEmpty/
// confirm-text-mode-modal) deve chamar isto.
const MIN_EDITOR_LINES = 41;
export const padCodeToMinLines = function (code, minLines = MIN_EDITOR_LINES) {
    const missingLines = minLines - code.split('\n').length;
    return missingLines > 0 ? code + '\n'.repeat(missingLines) : code;
};
