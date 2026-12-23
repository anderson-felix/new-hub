/**
 * Orquestra validar + gravar o script MicroPython gerado no ESP32 já
 * conectado. MicroPython não tem etapa de compilação (é interpretado direto
 * na placa), então no lugar disso o código passa antes por uma checagem de
 * sintaxe real no backend (ver python-syntax-service.js): só se ela passar
 * é que `main.py` é gravado via Raw REPL e a placa reiniciada. Ver
 * raw-repl.js para o protocolo de gravação.
 *
 * Antes de gravar também confere se a placa tem MicroPython de verdade — quem
 * acabou de mandar um sketch C++ pra ela não tem mais (ver
 * micropython-firmware.js).
 */
import {writeMainPy, parseRuntimeError} from './raw-repl';
import {ensureMicroPython} from './micropython-firmware';
import {getBoardLink} from '../board-connection';
import {isSupported as isWebSerialSupported} from '../board-serial/web-serial';
import {checkPythonSyntax, formatSyntaxError} from './python-syntax-service';
import uiText from '../ui-text';

/**
 * Valida a sintaxe de `code` e, se válida, grava como `main.py` no ESP32 já
 * conectado.
 * @param {string} code - código MicroPython gerado pelo micropython-generator.
 * @param {object} callbacks - `{onPhaseChange, onError, onSyntaxError, onProgress}`.
 *   `onPhaseChange` recebe
 *   'ready'|'checking'|'firmware'|'flying'|'success'|'failure'.
 *   `onProgress` (opcional) recebe o percentual (0-100) enquanto o firmware
 *   do MicroPython está sendo gravado, e `null` quando essa etapa acaba.
 *   `onSyntaxError` (opcional) recebe o resultado bruto de `checkPythonSyntax`
 *   (`{errorType, line, column, message, lineText}`) quando a sintaxe é
 *   inválida - pra quem tem um editor de código marcar a linha, além da
 *   mensagem já formatada que `onError` recebe.
 * @param {File[]} [libraryFiles] - módulos .py opcionais (modo código - ver
 *   text-code-editor.jsx) gravados na placa junto do main.py, com o próprio
 *   nome de arquivo (ver raw-repl.js). Só a sintaxe de `code` é checada -
 *   bibliotecas de terceiros são gravadas como estão, sem validação.
 * @returns {Promise<void>} resolve quando o ciclo (com sucesso ou falha) terminar.
 */
// Quanto tempo ouvir a placa depois do reset esperando um traceback. O erro
// que trava o script (import faltando, nome errado) estoura na primeira volta;
// mais que isso só atrasaria o "deu certo" de quem não tem erro nenhum.
const RUNTIME_WATCH_MS = 1500;

/**
 * @param {object} error - `{errorType, line, message}` de parseRuntimeError.
 * @returns {string} mensagem pronta pro popup.
 */
const formatRuntimeError = function (error) {
    const where = error.line ? ` (linha ${error.line})` : '';
    return uiText('Erro ao rodar na placa{0}: {1}: {2}', where, error.errorType, error.message);
};

export const uploadMicroPythonScript = async function (code, callbacks, libraryFiles) {
    const {onPhaseChange, onError, onSyntaxError, onProgress} = callbacks;

    if (!isWebSerialSupported()) {
        onError(uiText('Web Serial API não suportada neste navegador.'));
        onPhaseChange('failure');
        return;
    }

    const link = getBoardLink();
    if (!link || !link.isConnected) {
        onError(uiText('O ESP32 não está conectado. Clique no botão "Conectar" primeiro.'));
        onPhaseChange('failure');
        return;
    }

    if (!code) {
        onError(uiText('Código vazio!'));
        onPhaseChange('failure');
        return;
    }

    onPhaseChange('ready');
    try {
        onPhaseChange('checking');
        const syntaxResult = await checkPythonSyntax(code);
        if (!syntaxResult.valid) {
            onPhaseChange('failure');
            onError(formatSyntaxError(syntaxResult));
            if (onSyntaxError) onSyntaxError(syntaxResult);
            return;
        }

        // Sintaxe OK: agora a placa. Se ela não responder como MicroPython
        // (placa nova, ou que acabou de receber um sketch C++), o firmware é
        // gravado aqui antes de qualquer main.py.
        await ensureMicroPython(link, {onPhaseChange, onProgress});

        onPhaseChange('flying');
        const readLibraryFiles = await Promise.all(
            (libraryFiles || []).map(
                async file => ({name: file.name, content: await file.text()})
            )
        );
        // A escuta depois do reset é o que faz erro de EXECUÇÃO aparecer.
        // MicroPython não compila antes: `import ssd1306` sem a biblioteca na
        // placa, nome errado, pino inválido - nada disso existe até o script
        // rodar, e o traceback sai na serial, onde ninguém estava olhando.
        const output = await writeMainPy(link, code, readLibraryFiles, RUNTIME_WATCH_MS);
        const runtimeError = parseRuntimeError(output);
        if (runtimeError) {
            onPhaseChange('failure');
            onError(formatRuntimeError(runtimeError));
            if (onSyntaxError) onSyntaxError(runtimeError);
            return;
        }

        onPhaseChange('success');
    } catch (error) {
        // eslint-disable-next-line no-console
        console.error('[Upload]', error);
        onPhaseChange('failure');
        const message = error instanceof Error ? error.message : String(error);
        onError(message);
    }
};
