/**
 * Gravação automática do firmware StandardFirmata da PiBoard via STK500v1.
 *
 * Quando o usuário usa o Code Hub (Modo Upload) para enviar um sketch C++
 * para a PiBoard, o binário compilado sobrescreve o StandardFirmata na flash
 * do ATmega328P. Ao voltar para o Palco e clicar em "Conectar placa", a porta
 * serial abre, mas a placa não responde ao handshake do Firmata
 * (`BoardNotRespondingError`).
 *
 * Este módulo permite que a extensão PiBoard grave automaticamente o
 * `StandardFirmata.ino.hex` oficial do PiCode (9600 baud + suporte a HC-SR04
 * via sysex 0x62) diretamente pelo navegador usando STK500v1 sobre o
 * `WebSerialLink` já aberto, sem depender de servidor externo.
 */

import STANDARD_FIRMATA_HEX from './standard-firmata-hex';

const STK = {
    OK: 0x10,
    IN_SYNC: 0x14,
    CRC_EOP: 0x20,
    GET_SYNC: 0x30,
    ENTER_PROGMODE: 0x50,
    LEAVE_PROGMODE: 0x51,
    LOAD_ADDRESS: 0x55,
    PROG_PAGE: 0x64
};

const PAGE_SIZE = 128;
const BOOTLOADER_START_DELAY_MS = 700;
// Tenta primeiro 115200 (Optiboot: PiBoard, Uno, Nano novo) e depois 57600
// (Arduino Nano com bootloader antigo).
const UPLOAD_BAUD_RATES = [115200, 57600];

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Converte texto Intel HEX num array plano de bytes da flash, preenchendo
 * lacunas com 0xFF.
 * @param {string} text - conteúdo do arquivo .hex.
 * @returns {number[]} bytes da imagem de flash.
 */
const parseHexFile = function (text) {
    const bytes = [];
    const lines = text.split(/\r?\n/);

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith(':')) continue;

        const len = parseInt(trimmed.substring(1, 3), 16);
        const addr = parseInt(trimmed.substring(3, 7), 16);
        const type = parseInt(trimmed.substring(7, 9), 16);

        if (type === 1) break; // EOF
        if (type !== 0) continue;

        for (let i = 0; i < len; i++) {
            bytes[addr + i] = parseInt(trimmed.substring(9 + (i * 2), 11 + (i * 2)), 16);
        }
    }

    const maxAddr = bytes.length;
    for (let i = 0; i < maxAddr; i++) {
        if (typeof bytes[i] === 'undefined') bytes[i] = 0xFF;
    }

    return bytes;
};

let cachedFirmataBytes = null;
const getFirmataBytes = () => {
    if (!cachedFirmataBytes) {
        cachedFirmataBytes = parseHexFile(STANDARD_FIRMATA_HEX);
    }
    return cachedFirmataBytes;
};

const formatPageAddress = address => [address % 256, Math.floor(address / 256)];

const formatCodeLength = length => [Math.floor(length / 256), length % 256];

const writeSTKCommands = (link, ...commands) =>
    link.write(new Uint8Array([...commands, STK.CRC_EOP]));

const waitForDeviceSync = (link, timeoutMs = 1000) => new Promise((resolve, reject) => {
    const handle = {};
    handle.timer = setTimeout(() => {
        handle.unsubscribe();
        reject(new Error(`STK500_TIMEOUT (${timeoutMs}ms)`));
    }, timeoutMs);

    handle.unsubscribe = link.onData(data => {
        if (data.includes(STK.OK)) {
            clearTimeout(handle.timer);
            handle.unsubscribe();
            resolve();
        }
    });
});

const writeCodePage = async (link, code, pageAddress) => {
    await writeSTKCommands(link, STK.LOAD_ADDRESS, ...formatPageAddress(pageAddress));
    await waitForDeviceSync(link);

    const [lenHigh, lenLow] = formatCodeLength(code.length);
    await writeSTKCommands(link, STK.PROG_PAGE, lenHigh, lenLow, 0x46 /* 'F' = flash */, ...code);
    await waitForDeviceSync(link);
};

const loopThroughCodePages = async (link, firmwareBytes, onProgress) => {
    const totalPages = Math.ceil(firmwareBytes.length / PAGE_SIZE);
    let currentPage = 0;

    for (let addr = 0; addr < firmwareBytes.length; addr += PAGE_SIZE) {
        currentPage++;
        if (onProgress && (currentPage === 1 || currentPage % 5 === 0 || currentPage === totalPages)) {
            onProgress(Math.round((currentPage / totalPages) * 100));
        }

        const chunk = firmwareBytes.slice(addr, addr + PAGE_SIZE);
        const isEmpty = chunk.every(byte => byte === 0xFF);
        if (isEmpty) continue;

        const pageAddress = addr / 2;
        await writeCodePage(link, chunk, pageAddress);
    }
};

const uploadWithStk500 = async (link, firmwareBytes, onProgress) => {
    // Pulso de DTR para resetar o ATmega328P e entrar no bootloader
    try {
        await link.setSignals({dataTerminalReady: false});
        await delay(100);
        await link.setSignals({dataTerminalReady: true});
        await delay(50);
        await link.setSignals({dataTerminalReady: false});
    } catch (error) {
        // Ignora se a plataforma não expuser sinais de controle
    }

    await delay(BOOTLOADER_START_DELAY_MS);

    let synced = false;
    for (let attempt = 0; attempt < 5 && !synced; attempt++) {
        try {
            await writeSTKCommands(link, STK.GET_SYNC);
            await waitForDeviceSync(link, 400);
            synced = true;
        } catch (error) {
            await delay(100);
        }
    }
    if (!synced) {
        const err = new Error('STK500_SYNC_FAILED');
        err.name = 'Stk500SyncError';
        throw err;
    }

    await writeSTKCommands(link, STK.ENTER_PROGMODE);
    await waitForDeviceSync(link);

    await loopThroughCodePages(link, firmwareBytes, onProgress);

    await writeSTKCommands(link, STK.LEAVE_PROGMODE);
    await waitForDeviceSync(link);
};

/**
 * Grava o `StandardFirmata.ino.hex` na PiBoard usando a porta já selecionada
 * em `link` e, ao terminar, reabre `link` no baud original (`9600`).
 *
 * @param {object} link - instância de `WebSerialLink` já conectada à porta escolhida.
 * @param {?Function} onProgress - recebe o percentual (0–100) durante a gravação.
 * @returns {Promise<void>} resolve com a porta reaberta no baud do Firmata.
 */
export const flashPiBoardFirmata = async function (link, onProgress) {
    const port = link.port;
    const firmataBaudRate = link.baudRate || 9600;
    const firmwareBytes = getFirmataBytes();

    let lastError = null;
    for (const uploadBaud of UPLOAD_BAUD_RATES) {
        try {
            await link.disconnect();
            await delay(100);
            await link.connect(port, {baudRate: uploadBaud});
            await uploadWithStk500(link, firmwareBytes, onProgress);
            lastError = null;
            break;
        } catch (error) {
            lastError = error;
        }
    }

    await link.disconnect();
    await delay(300);

    if (lastError) {
        throw lastError;
    }

    await link.connect(port, {baudRate: firmataBaudRate});
};
