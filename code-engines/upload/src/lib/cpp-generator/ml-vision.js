/**
 * Tradução C++ dos blocos do Vision Lab.
 *
 * Porta do gerador do hub-web (src/_base/generators/board/ml.ts), incluindo o
 * protocolo: quem reconhece é o COMPUTADOR (câmera + modelo, na janela de
 * reconhecimento), e ele manda pela serial uma linha por leitura, no formato
 *
 *     classe:porcentagem\n     (ex.: "gato:95")
 *
 * O sketch gerado só lê essa linha e guarda a última classe/porcentagem. Sem
 * `:`, a linha inteira é tratada como nome de classe e a porcentagem vira 100
 * - é o que mantém compatível com quem manda só o nome.
 */
import {cppGenerator} from './core';

/*
 * SEM `String`, DE PROPÓSITO.
 *
 * O gerador do hub-web usava `String` e `Serial.readStringUntil()`. Num Uno ou
 * Nano isso é pedir problema: são 2 KB de RAM no total, e cada String aloca no
 * heap - dentro de um `loop()`, o heap fragmenta até a placa travar ou reiniciar
 * sozinha, sem erro nenhum na tela. Aqui o nome da classe vive num buffer fixo,
 * declarado uma vez.
 *
 * A leitura também DRENA tudo que chegou a cada chamada (`while
 * Serial.available()`), ficando com a última linha completa. O buffer de
 * recepção do Arduino tem só 64 bytes: ler de um em um, uma linha por volta do
 * loop, deixaria ele encher e o resto dos bytes seria descartado pelo hardware
 * - que é justamente o travamento de buffer que se quer evitar.
 */
const ML_CLASS_SIZE = 24;
const ML_LINE_SIZE = 40;

const READ_ML_SERIAL = [
    'void readMLSerial() {',
    `  static char mlBuffer[${ML_LINE_SIZE}];`,
    '  static byte mlLength = 0;',
    '  while (Serial.available()) {',
    '    char c = Serial.read();',
    '    if (c == \'\\n\' || c == \'\\r\') {',
    '      if (mlLength > 0) {',
    '        mlBuffer[mlLength] = \'\\0\';',
    '        char *sep = strchr(mlBuffer, \':\');',
    '        if (sep) {',
    '          *sep = \'\\0\';',
    '          mlLastConfidence = atof(sep + 1);',
    '        } else {',
    '          mlLastConfidence = 100.0;',
    '        }',
    `        strncpy(mlLastClass, mlBuffer, ${ML_CLASS_SIZE - 1});`,
    `        mlLastClass[${ML_CLASS_SIZE - 1}] = '\\0';`,
    '        mlLength = 0;',
    '      }',
    `    } else if (mlLength < ${ML_LINE_SIZE - 1}) {`,
    '      mlBuffer[mlLength++] = c;',
    '    }',
    '    // Linha maior que o buffer: o excesso é descartado até a quebra de',
    '    // linha, em vez de escrever fora do array.',
    '  }',
    '}'
].join('\n');

/**
 * Registra o que todo bloco do Vision Lab precisa: a serial aberta, as duas
 * variáveis de estado e a função de leitura.
 * @param {object} generator - o cppGenerator.
 * @returns {void}
 */
const useMlSerial = function (generator) {
    generator.definitions_.setup_serial = 'Serial.begin(9600);';
    generator.definitions_.var_ml_state =
        `char mlLastClass[${ML_CLASS_SIZE}] = "";\nfloat mlLastConfidence = 0.0;`;
    generator.definitions_.func_read_ml_serial = READ_ML_SERIAL;
};

/**
 * O nome da classe vem do modelo treinado pela pessoa e entra numa string
 * literal do C++ - aspas e barra invertida precisam sair escapadas.
 * @param {string} name - nome da classe.
 * @returns {string} literal C++ pronto.
 */
const asCppString = function (name) {
    const escaped = String(name || '')
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"');
    return `"${escaped}"`;
};

cppGenerator.forBlock.mlVision_whenClassIdentified = (block, generator) => {
    useMlSerial(generator);
    const className = asCppString(generator.getFieldValue(block, 'CLASS', ''));
    const body = generator.indent(generator.statementToCode(block, 'SUBSTACK').trimEnd());
    return `readMLSerial();\nif (strcmp(mlLastClass, ${className}) == 0) {\n${body ? `${body}\n` : ''}}\n`;
};

// Os três abaixo são valores, e valor não tem como "rodar" a leitura antes -
// daí o operador vírgula: `(readMLSerial(), expressão)` lê a serial e entrega
// o resultado da expressão, tudo dentro de um lugar onde só cabe um valor.
cppGenerator.forBlock.mlVision_isClassIdentified = (block, generator) => {
    useMlSerial(generator);
    const className = asCppString(generator.getFieldValue(block, 'CLASS', ''));
    return `(readMLSerial(), strcmp(mlLastClass, ${className}) == 0)`;
};

cppGenerator.forBlock.mlVision_getIdentifiedClass = (block, generator) => {
    useMlSerial(generator);
    return '(readMLSerial(), mlLastClass)';
};

cppGenerator.forBlock.mlVision_getConfidence = (block, generator) => {
    useMlSerial(generator);
    const className = asCppString(generator.getFieldValue(block, 'CLASS', ''));
    return `(readMLSerial(), strcmp(mlLastClass, ${className}) == 0 ? mlLastConfidence : 0.0)`;
};
