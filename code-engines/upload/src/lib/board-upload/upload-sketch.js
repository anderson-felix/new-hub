/**
 * Orquestra compilar + gravar o sketch C++ na placa: compila via API externa,
 * converte o .hex pra bytes, troca o baud da porta já conectada pra 115200 e
 * grava via STK500. Porta de `hub-web/src/_base/use-cases/UploadFirmwareUseCase.ts`.
 */
import {parseHexFile, delay} from './byte-utils';
import {uploadConfig} from './stk500-constants';
import {uploadFirmware} from './stk500';
import {compile, parseCompileError} from './compiler-service';
import {getBoardLink} from '../board-connection';
import {isSupported as isWebSerialSupported} from '../board-serial/web-serial';
import uiText from '../ui-text';

const RECONNECT_DELAY_MS = 500;

const COMPILATION_ERROR_PREFIX = 'COMPILATION_ERROR|';

const translateError = function (message) {
    if (message.includes('device was disconnected') || message.includes('NetworkError')) {
        return uiText('Cabo USB desconectado ou placa perdida!');
    }
    if (message.includes('Access denied') || message.includes('is already open')) {
        return uiText('Acesso à porta negado. Feche outros programas (Arduino IDE, monitor serial...).');
    }
    if (message.includes('Port not found') || message.includes('no port')) {
        return uiText('Placa não encontrada. Reconecte o USB.');
    }
    if (message.includes('Failed to execute \'open\'')) {
        return uiText('Erro ao abrir a porta USB. Tente novamente.');
    }
    if (message.includes('An unknown system error has occurred')) {
        return uiText('Erro de sistema desconhecido. Desconecte e reconecte o cabo USB.');
    }
    return message;
};

/**
 * Compila `code` e grava o binário resultante na placa já conectada.
 * @param {string} code - código C++ gerado pelo cpp-generator.
 * @param {object} callbacks - `{onPhaseChange, onError, onTimeout, onSyntaxError, onProgress}`.
 *   `onPhaseChange` recebe 'ready'|'compiling'|'flying'|'success'|'failure'.
 *   `onProgress` (opcional) recebe o percentual (0-100) da gravação página a
 *   página (ver stk500.js) e `null` quando ela termina.
 *   `onError` recebe uma mensagem já resumida/traduzida - o log bruto do
 *   arduino-cli (caminhos internos etc.) só vai pro console, nunca pro
 *   usuário final. `onSyntaxError` (opcional) recebe
 *   `{errorType, line, column, message}` quando dá pra extrair a linha do
 *   erro (ver compiler-service.js#parseCompileError) - pra quem tem um
 *   editor de código marcar a linha.
 * @param {File[]} [libraryFiles] - bibliotecas .zip opcionais (modo código, C++ apenas
 *   - ver text-code-editor.jsx) repassadas pro compilador junto do código.
 * @returns {Promise<void>} resolve quando o ciclo (com sucesso ou falha) terminar.
 */
export const uploadSketch = async function (code, callbacks, libraryFiles) {
    const {onPhaseChange, onError, onTimeout, onSyntaxError, onProgress} = callbacks;

    if (!isWebSerialSupported()) {
        onError(uiText('Web Serial API não suportada neste navegador.'));
        onPhaseChange('failure');
        return;
    }

    const link = getBoardLink();
    if (!link || !link.isConnected) {
        onError(uiText('A placa não está conectada. Clique no botão "Conectar" primeiro.'));
        onPhaseChange('failure');
        return;
    }

    if (!code) {
        onError(uiText('Código vazio!'));
        onPhaseChange('failure');
        return;
    }

    const originalBaud = link.baudRate;
    const port = link.port;

    onPhaseChange('ready');

    try {
        onPhaseChange('compiling');
        const result = await compile(code, libraryFiles);

        onPhaseChange('flying');
        if (onProgress) onProgress(0);
        const firmwareBytes = parseHexFile(result.hex);

        // Chrome não abre a mesma porta física em dois baud rates ao mesmo
        // tempo: solta a conexão atual antes de reabrir a 115200 pro STK500.
        await link.disconnect();
        await delay(100);
        await link.connect(port, {baudRate: uploadConfig.UPLOAD_BAUD_RATE});

        await uploadFirmware(link, firmwareBytes, onProgress);
        await link.disconnect();

        if (onProgress) onProgress(null);
        onPhaseChange('success');
    } catch (error) {
        // Log completo (caminhos internos, saída bruta do arduino-cli etc.)
        // só vai pro console - o popup mostra um resumo limpo pro usuário
        // final, e a linha específica do erro (quando dá pra extrair) já
        // fica destacada no editor via onSyntaxError.
        // eslint-disable-next-line no-console
        console.error('[Upload]', error);
        if (onProgress) onProgress(null);
        onPhaseChange('failure');

        const rawMessage = error instanceof Error ? error.message : String(error);
        let message;

        if (rawMessage.startsWith(COMPILATION_ERROR_PREFIX)) {
            const parsed = error && error.logs ? parseCompileError(error.logs) : null;
            if (parsed) {
                message = parsed.errorType === 'LinkError' ?
                    uiText('Erro de compilação: {0}', parsed.message) :
                    uiText('Erro de compilação (linha {0}): {1}', parsed.line, parsed.message);
                if (onSyntaxError) onSyntaxError(parsed);
            } else {
                message = uiText('Erro de compilação. Veja o console do navegador para o log completo.');
            }
        } else {
            message = translateError(rawMessage);
            if (rawMessage.includes('Timeout') && onTimeout) onTimeout();
        }

        onError(message);
    } finally {
        // Reconecta no baud original pra deixar "Conectar" num estado consistente.
        try {
            await delay(RECONNECT_DELAY_MS);
            await link.connect(port, {baudRate: originalBaud});
        } catch (reconnectError) {
            // eslint-disable-next-line no-console
            console.warn('[Upload] Falha ao reconectar após upload:', reconnectError);
        }
    }
};
