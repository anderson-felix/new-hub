/**
 * Grava um script MicroPython como `main.py` no ESP32 via Raw REPL, seguindo
 * o plano de referência do usuário (Web Serial -> ESP32/MicroPython):
 *
 *   1. Ctrl+C (\x03) duas vezes — interrompe um `while True:` que esteja rodando.
 *   2. Ctrl+A (\x01) — entra em Raw REPL (sem eco, sem autoformatação).
 *   3. Pra cada biblioteca .py anexada (ver text-code-editor.jsx), injeta um
 *      script que escreve o módulo com o próprio nome do arquivo e executa
 *      (Ctrl+D) antes de seguir pro próximo — o Raw REPL aceita vários blocos
 *      em sequência sem sair do modo raw.
 *   4. Injeta um script Python que escreve `main.py` com o conteúdo gerado.
 *   5. Ctrl+D (\x04) — executa o payload injetado no passo 4.
 *   6. Ctrl+B (\x02) — volta ao REPL normal (interativo).
 *   7. Ctrl+D (\x04) — soft reset, que já roda o novo `main.py` (que pode
 *      importar as bibliotecas gravadas no passo 3, já que ficam no mesmo
 *      sistema de arquivos da placa).
 *
 * Diferente do STK500 (Arduino/PiBoard), aqui não tem etapa de compilação:
 * MicroPython é interpretado, só precisa escrever o texto e reiniciar.
 */
import {delay} from './byte-utils';

const CTRL_C = '\x03';
const CTRL_A = '\x01';
const CTRL_B = '\x02';
const CTRL_D = '\x04';

const INTERRUPT_DELAY_MS = 500;
const EXECUTE_DELAY_MS = 500;

const textEncoder = new TextEncoder();

const send = (link, text) => link.write(textEncoder.encode(text));

/**
 * Escapa `\` e `'''` pra poder embutir `content` dentro de um literal Python
 * delimitado por aspas triplas simples sem quebrar a sintaxe do payload.
 * @param {string} content - texto a embutir no payload.
 * @returns {string} texto escapado.
 */
const escapeForPythonTripleQuote = function (content) {
    return content
        .replace(/\\/g, '\\\\')
        .replace(/'''/g, '\\\'\\\'\\\'');
};

// Grava um único arquivo já dentro do Raw REPL e executa o bloco antes de
// devolver — cada arquivo (biblioteca ou main.py) é um payload/Ctrl+D
// separado, não dá pra acumular tudo num só bloco.
// `JSON.stringify(filename)` gera um literal de string válido tanto em JSON
// quanto em Python (aspas duplas) - mais seguro que embutir o nome do
// arquivo cru, que vem de `File.name` (poderia ter aspas/backslash).
const writeFile = async function (link, filename, content) {
    const escaped = escapeForPythonTripleQuote(content);
    const payload = `\nf = open(${JSON.stringify(filename)}, 'w')\nf.write('''${escaped}''')\nf.close()\n`;
    await send(link, payload);
    await send(link, CTRL_D);
    await delay(EXECUTE_DELAY_MS);
};

/**
 * Junta tudo que a placa imprimir durante `durationMs`.
 * @param {object} link - WebSerialLink conectado.
 * @param {number} durationMs - janela de escuta.
 * @returns {Promise<string>} texto recebido.
 */
const collectOutput = function (link, durationMs) {
    return new Promise(resolve => {
        const decoder = new TextDecoder();
        let text = '';
        const unsubscribe = link.onData(bytes => {
            text += decoder.decode(bytes, {stream: true});
        });
        setTimeout(() => {
            unsubscribe();
            resolve(text);
        }, durationMs);
    });
};

/**
 * Escreve `content` como `main.py` no ESP32 (mais as bibliotecas .py
 * opcionais em `libraryFiles`, cada uma com o próprio nome de arquivo) e
 * reinicia a placa pra rodar o novo `main.py`. Espera que `link` já esteja
 * conectado (baud do REPL do MicroPython, 115200 — ver
 * lib/board-connection.js).
 * @param {object} link - WebSerialLink já conectado ao ESP32.
 * @param {string} content - conteúdo do arquivo main.py.
 * @param {{name: string, content: string}[]} [libraryFiles] - módulos .py
 *   extras a gravar antes do main.py, já lidos como texto (ver
 *   upload-micropython.js).
 * @param {number} [listenMs] - quanto tempo ficar ouvindo a placa DEPOIS do
 *   reset. MicroPython é interpretado: erro de execução (import que não
 *   existe, nome errado, pino inválido) só aparece quando o script roda, e
 *   aparece onde ninguém estava olhando - a própria serial. Ouvindo um pouco
 *   aqui, o traceback chega pra quem gravou em vez de se perder.
 * @returns {Promise<string>} o que a placa imprimiu na janela de escuta ('' se
 *   `listenMs` for 0).
 */
export const writeMainPy = async function (link, content, libraryFiles = [], listenMs = 0) {
    // 1. Interrompe a execução atual.
    await send(link, CTRL_C + CTRL_C);
    await delay(INTERRUPT_DELAY_MS);

    // 2. Raw REPL.
    await send(link, CTRL_A);
    await delay(200);

    // 3. Bibliotecas primeiro, main.py por último - se main.py tiver um
    // "import" de um dos módulos, ele já precisa existir no sistema de
    // arquivos quando a placa reiniciar e rodar main.py.
    for (const libraryFile of libraryFiles) {
        await writeFile(link, libraryFile.name, libraryFile.content);
    }
    await writeFile(link, 'main.py', content);

    // 4. Volta ao REPL normal.
    await send(link, CTRL_B);

    // 5. A escuta é ligada ANTES do reset: o traceback de um erro logo no
    // começo do script (um import que não existe, por exemplo) chega
    // milissegundos depois do Ctrl-D, e quem se inscrevesse depois já o
    // teria perdido.
    const output = listenMs > 0 ? collectOutput(link, listenMs) : null;

    // 6. Soft reset: já roda o main.py novo.
    await send(link, CTRL_D);

    return output ? output : Promise.resolve('');
};

// O traceback do MicroPython termina com a linha da exceção, e traz o número
// da linha do arquivo que quebrou:
//
//   Traceback (most recent call last):
//     File "main.py", line 12, in <module>
//   NameError: name 'x' isn't defined
//
const TRACEBACK_MARKER = 'Traceback (most recent call last):';
const TRACEBACK_LINE = /File "[^"]*", line (\d+)/g;
const EXCEPTION_LINE = /^([A-Za-z_][\w.]*(?:Error|Exception|Interrupt|Exit)):?\s*(.*)$/;

/**
 * Procura um erro de execução no que a placa imprimiu depois do reset.
 * @param {string} output - texto capturado por writeMainPy.
 * @returns {?object} `{errorType, line, column, message}` no mesmo formato do
 *   erro de sintaxe (ver python-syntax-service.js), ou null se não houve erro.
 */
export const parseRuntimeError = function (output) {
    if (!output || !output.includes(TRACEBACK_MARKER)) return null;

    const traceback = output.slice(output.lastIndexOf(TRACEBACK_MARKER));

    // A última ocorrência é a mais funda da pilha - a linha que realmente
    // quebrou, não a que chamou.
    let line = null;
    let match;
    TRACEBACK_LINE.lastIndex = 0;
    while ((match = TRACEBACK_LINE.exec(traceback)) !== null) {
        line = Number(match[1]);
    }

    // Depois do traceback a placa volta a imprimir o prompt do REPL (">>>"),
    // então a última linha do texto costuma ser ele, não a exceção. A busca
    // vem de trás pra frente até achar a linha que PARECE uma exceção.
    const lines = traceback.split(/\r?\n/).map(text => text.trim())
        .filter(text => text && text !== '>>>' && text !== '...');

    let exception = null;
    for (let i = lines.length - 1; i >= 0 && !exception; i--) {
        exception = EXCEPTION_LINE.exec(lines[i]);
    }

    return {
        errorType: exception ? exception[1] : 'RuntimeError',
        line: line,
        column: 1,
        message: exception ? (exception[2] || exception[1]) : (lines[lines.length - 1] || '')
    };
};
