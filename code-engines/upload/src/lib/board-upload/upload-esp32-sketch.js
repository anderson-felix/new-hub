/**
 * Orquestra compilar + gravar C++ (Arduino) no ESP32: compila via API externa
 * (core esp32:esp32, devolve a imagem de flash já mesclada) e grava usando o
 * protocolo do esptool (via esptool-js), bem diferente do STK500 usado pro
 * AVR em upload-sketch.js. Ver compiler-service-esp32.js pro formato da
 * resposta.
 */
import {Transport, ESPLoader} from 'esptool-js';
import {base64ToUint8Array, delay} from './byte-utils';
import {compileEsp32} from './compiler-service-esp32';
import {parseCompileError} from './compiler-service';
import {translateEsptoolError} from './esptool-errors';
import {getBoardLink} from '../board-connection';
import {isSupported as isWebSerialSupported} from '../board-serial/web-serial';
import uiText from '../ui-text';

const RECONNECT_DELAY_MS = 500;
const COMPILATION_ERROR_PREFIX = 'COMPILATION_ERROR|';

// Endereço 0x0: o binário que o backend devolve já é a imagem de flash
// COMPLETA (bootloader @0x1000 + partições @0x8000 + boot_app0 + app),
// mesclada pelo próprio arduino-cli via --export-binaries - grava tudo de
// uma vez, sem precisar de múltiplos offsets.
const ESP32_FLASH_ADDRESS = 0x0;
const ESP32_ROM_BAUD_RATE = 115200;

/**
 * Compila `code` (C++) pro ESP32 e grava o binário resultante na placa já
 * conectada, via esptool.
 * @param {string} code - código C++ (Arduino) gerado ou escrito à mão.
 * @param {object} callbacks - `{onPhaseChange, onError, onSyntaxError, onProgress}`.
 *   `onPhaseChange` recebe 'ready'|'compiling'|'flying'|'success'|'failure'.
 *   `onSyntaxError` (opcional) recebe `{errorType, line, column, message}`
 *   quando dá pra extrair a linha do erro (ver
 *   compiler-service.js#parseCompileError).
 *   `onProgress` (opcional) recebe o percentual (0-100) da gravação e `null`
 *   quando ela termina - a imagem do ESP32 tem ~1 MB e leva dezenas de
 *   segundos, então a barra é o que mostra que não travou.
 * @param {File[]} [libraryFiles] - bibliotecas .zip opcionais (modo código -
 *   ver text-code-editor.jsx) repassadas pro compilador junto do código.
 * @returns {Promise<void>} resolve quando o ciclo (com sucesso ou falha) terminar.
 */
export const uploadEsp32Sketch = async function (code, callbacks, libraryFiles) {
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

    const port = link.port;
    const originalBaud = link.baudRate;

    onPhaseChange('ready');

    try {
        onPhaseChange('compiling');
        const result = await compileEsp32(code, libraryFiles);
        const firmwareBytes = base64ToUint8Array(result.binary);

        onPhaseChange('flying');
        if (onProgress) onProgress(0);

        // esptool-js precisa gerenciar a porta sozinho (reset via DTR/RTS pro
        // modo bootloader da ROM, leitura/escrita própria) - o WebSerialLink
        // não pode continuar segurando o lock dela ao mesmo tempo.
        await link.disconnect();

        const transport = new Transport(port, true);
        const esploader = new ESPLoader({transport, baudrate: ESP32_ROM_BAUD_RATE});
        await esploader.main();
        await esploader.writeFlash({
            fileArray: [{data: firmwareBytes, address: ESP32_FLASH_ADDRESS}],
            flashMode: 'dio',
            flashFreq: '40m',
            flashSize: '4MB',
            eraseAll: false,
            compress: true,
            reportProgress: (fileIndex, written, total) => {
                if (onProgress && total > 0) onProgress(Math.round((written / total) * 100));
            }
        });
        await esploader.after('hard_reset');
        await transport.disconnect();

        if (onProgress) onProgress(null);
        onPhaseChange('success');
    } catch (error) {
        // Log completo só no console - popup mostra um resumo limpo, mesmo
        // padrão de upload-sketch.js.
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
            // Erro do esptool vem em termos do protocolo ("failed with status
            // 199,0"); vira uma frase com o que tentar - ver esptool-errors.js.
            message = translateEsptoolError(rawMessage);
        }

        onError(message);
    } finally {
        // Reabre a porta pro estado de "Conectar" continuar consistente,
        // mesmo padrão de upload-sketch.js - independente do firmware que
        // está rodando agora na placa.
        try {
            await delay(RECONNECT_DELAY_MS);
            await link.connect(port, {baudRate: originalBaud});
        } catch (reconnectError) {
            // eslint-disable-next-line no-console
            console.warn('[Upload] Falha ao reconectar após upload:', reconnectError);
        }
    }
};
