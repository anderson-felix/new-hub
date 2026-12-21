/**
 * Artbot em MicroPython: não existe.
 *
 * Os blocos do Artbot são traduzidos em cima da biblioteca Otto.h, que é
 * C++/Arduino (ver cpp-generator/artbot.js). No ESP32 em MicroPython não há
 * equivalente, então em vez de cair no "# TODO: bloco sem gerador" genérico do
 * core, cada bloco vira um comentário que explica o que fazer.
 */
import {microPythonGenerator} from './core';

const ARTBOT_OPCODES = [
    'artbot_move',
    'artbot_turn',
    'artbot_action',
    'artbot_dance',
    'artbot_sing',
    'artbot_home',
    'artbot_is_obstacle'
];

const AVISO = '# O Artbot só funciona em C++ (biblioteca Otto): escolha a PiBoard, o Uno ou o Nano.\n';

for (const opcode of ARTBOT_OPCODES) {
    // `artbot_` na frente é o id da extensão, que o scratch-vm cola no opcode.
    microPythonGenerator.forBlock[`artbot_${opcode}`] = () => AVISO;
}
