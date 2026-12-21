/**
 * Tradução MicroPython dos blocos do Vision Lab.
 *
 * Mesmo protocolo do C++ (ver cpp-generator/ml-vision.js): o computador manda
 * `classe:porcentagem` por linha na serial e a placa só lê. A diferença é como
 * se lê sem travar o programa - no ESP32 a serial do REPL é a entrada padrão,
 * então a leitura usa `select.poll` pra perguntar "chegou alguma coisa?" antes
 * de ler. Sem isso, `sys.stdin.readline()` congelaria o `while True` inteiro
 * esperando uma linha que talvez não venha.
 */
import {microPythonGenerator} from './core';

const READ_ML_SERIAL = [
    'ml_last_class = ""',
    'ml_last_confidence = 0.0',
    '_ml_poll = select.poll()',
    '_ml_poll.register(sys.stdin, select.POLLIN)',
    '',
    '',
    'def read_ml_serial():',
    '    global ml_last_class, ml_last_confidence',
    '    while _ml_poll.poll(0):',
    '        linha = sys.stdin.readline()',
    '        if not linha:',
    '            return',
    '        linha = linha.strip()',
    '        if not linha:',
    '            continue',
    '        if ":" in linha:',
    '            nome, _, valor = linha.partition(":")',
    '            ml_last_class = nome',
    '            try:',
    '                ml_last_confidence = float(valor)',
    '            except ValueError:',
    '                ml_last_confidence = 0.0',
    '        else:',
    '            ml_last_class = linha',
    '            ml_last_confidence = 100.0'
].join('\n');

/**
 * Registra os imports e a função de leitura no topo do script.
 * @param {object} generator - o microPythonGenerator.
 * @returns {void}
 */
const useMlSerial = function (generator) {
    generator.definitions_.import_sys = 'import sys, select';
    generator.definitions_.func_read_ml_serial = READ_ML_SERIAL;
};

const asPythonString = name => JSON.stringify(String(name || ''));

microPythonGenerator.forBlock.mlVision_whenClassIdentified = (block, generator) => {
    useMlSerial(generator);
    const className = asPythonString(generator.getFieldValue(block, 'CLASS', ''));
    const body = generator.indent(generator.statementToCode(block, 'SUBSTACK').trimEnd());
    return `read_ml_serial()\nif ml_last_class == ${className}:\n${body ? `${body}\n` : '    pass\n'}`;
};

// Em Python não existe o operador vírgula do C++: a leitura entra como uma
// linha antes de quem usa o valor não teria onde caber. Como estes blocos são
// valores, a atualização fica por conta do bloco "quando receber classe" (ou
// de qualquer outro bloco de comando do Vision Lab no mesmo laço).
microPythonGenerator.forBlock.mlVision_isClassIdentified = (block, generator) => {
    useMlSerial(generator);
    return `(ml_last_class == ${asPythonString(generator.getFieldValue(block, 'CLASS', ''))})`;
};

microPythonGenerator.forBlock.mlVision_getIdentifiedClass = (block, generator) => {
    useMlSerial(generator);
    return 'ml_last_class';
};

microPythonGenerator.forBlock.mlVision_getConfidence = (block, generator) => {
    useMlSerial(generator);
    const className = asPythonString(generator.getFieldValue(block, 'CLASS', ''));
    return `(ml_last_confidence if ml_last_class == ${className} else 0.0)`;
};
