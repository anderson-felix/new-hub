/**
 * Grava o firmware oficial do MicroPython em uma placa ESP32 via Web Serial + esptool-js.
 */
import {Transport, ESPLoader} from 'esptool-js';
import {translateEsptoolError} from './esptool-errors';
import uiText from '../ui-text';

const FIRMWARE_FLASH_ADDRESS = 0x1000;
const ESP32_ROM_BAUD_RATE = 115200;
const MIN_FIRMWARE_BYTES = 256 * 1024;
const RECONNECT_DELAY_MS = 500;
const FLASH_ATTEMPTS = 2;

const PROBE_TIMEOUT_MS = 1800;
const PROBE_ATTEMPTS = 2;
const RAW_REPL_BANNER = 'raw REPL; CTRL-B to exit';
const CTRL_A = '\x01';
const CTRL_B = '\x02';
const CTRL_C = '\x03';
const textEncoder = new TextEncoder();

const FIRMWARE_URL = process.env.MICROPYTHON_FIRMWARE_URL ||
    `${process.env.ROOT || ''}firmware/esp32-micropython.bin`;

const FIRMWARE_MISSING_MESSAGE = uiText(
    'O arquivo de firmware do MicroPython não foi encontrado em ' +
    '"static/firmware/esp32-micropython.bin" (ou MICROPYTHON_FIRMWARE_URL).'
);

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const probeOnce = function (link) {
    return new Promise(resolve => {
        const decoder = new TextDecoder();
        let buffer = '';
        let settled = false;
        let unsubscribe = null;
        let timer = null;

        const finish = function (answer) {
            if (settled) return;
            settled = true;
            if (unsubscribe) unsubscribe();
            clearTimeout(timer);
            resolve(answer);
        };

        unsubscribe = link.onData(bytes => {
            buffer += decoder.decode(bytes, {stream: true});
            if (buffer.includes(RAW_REPL_BANNER)) {
                finish(true);
                return;
            }
            if (buffer.length > 4096) buffer = buffer.slice(-128);
        });

        timer = setTimeout(() => finish(false), PROBE_TIMEOUT_MS);

        (async () => {
            try {
                await link.write(textEncoder.encode(`\r${CTRL_C}${CTRL_C}`));
                await delay(200);
                if (settled) return;
                await link.write(textEncoder.encode(`\r${CTRL_B}`));
                await delay(100);
                if (settled) return;
                buffer = '';
                await link.write(textEncoder.encode(`\r${CTRL_A}`));
            } catch (e) {
                finish(false);
            }
        })();
    });
};

/**
 * Descobre se a placa conectada está rodando MicroPython.
 * @param {object} link - WebSerialLink já conectado ao ESP32 (115200).
 * @returns {Promise<boolean>} `true` se o raw REPL do MicroPython respondeu.
 */
export const detectMicroPython = async function (link) {
    for (let attempt = 0; attempt < PROBE_ATTEMPTS; attempt++) {
        if (await probeOnce(link)) return true;
    }
    return false;
};

/**
 * Aguarda o MicroPython terminar o boot (inclusive formatação LittleFS no 1º boot) até responder ao raw REPL.
 * @param {object} link - WebSerialLink já conectado em 115200 baud.
 * @param {number} [timeoutMs] - tempo máximo de espera em ms.
 * @returns {Promise<void>}
 */
export const waitForMicroPythonRepl = async function (link, timeoutMs = 12000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        if (await probeOnce(link)) return;
        await delay(400);
    }
    throw new Error('MICROPYTHON_NO_REPL');
};

const flashOnce = async function (port, firmwareBytes, onProgress, compress) {
    const transport = new Transport(port, true);
    const esploader = new ESPLoader({transport, baudrate: ESP32_ROM_BAUD_RATE});

    try {
        await esploader.main();
        transport.flushInput();
        await esploader.writeFlash({
            fileArray: [{data: firmwareBytes, address: FIRMWARE_FLASH_ADDRESS}],
            flashMode: 'keep',
            flashFreq: 'keep',
            flashSize: 'keep',
            eraseAll: true,
            compress: compress,
            reportProgress: (fileIndex, written, total) => {
                if (onProgress && total > 0) onProgress(Math.round((written / total) * 100));
            }
        });
        await esploader.after('hard_reset');
    } finally {
        try {
            await transport.disconnect();
        } catch (error) {
            // porta já liberada pelo esptool
        }
    }
};

/**
 * Baixa o .bin do MicroPython e grava no `SerialPort` fornecido (a porta deve estar desconectada).
 * @param {object} port - instância de SerialPort obtida via Web Serial API.
 * @param {object} [callbacks] - `{onStage, onProgress}`.
 *   `onStage` recebe `'downloading' | 'flashing' | 'rebooting'`.
 *   `onProgress` recebe `0..100` (ou `null` quando a gravação terminar).
 * @returns {Promise<void>}
 */
export const flashMicroPythonToPort = async function (port, callbacks = {}) {
    const {onStage, onProgress} = callbacks;

    if (onStage) onStage('downloading');
    let response;
    try {
        response = await fetch(FIRMWARE_URL);
    } catch (error) {
        throw new Error(FIRMWARE_MISSING_MESSAGE);
    }
    if (!response.ok) throw new Error(FIRMWARE_MISSING_MESSAGE);

    const firmwareBytes = new Uint8Array(await response.arrayBuffer());
    if (firmwareBytes.length < MIN_FIRMWARE_BYTES) throw new Error(FIRMWARE_MISSING_MESSAGE);

    if (onStage) onStage('flashing');
    if (onProgress) onProgress(0);

    let lastError = null;
    for (let attempt = 0; attempt < FLASH_ATTEMPTS; attempt++) {
        try {
            await flashOnce(port, firmwareBytes, onProgress, attempt === 0);
            lastError = null;
            break;
        } catch (error) {
            lastError = error;
            if (attempt < FLASH_ATTEMPTS - 1) {
                await delay(RECONNECT_DELAY_MS * 2);
            }
        }
    }

    if (onProgress) onProgress(null);

    if (lastError) {
        throw new Error(translateEsptoolError(
            lastError instanceof Error ? lastError.message : String(lastError)
        ));
    }

    if (onStage) onStage('rebooting');
    await delay(RECONNECT_DELAY_MS);
};
