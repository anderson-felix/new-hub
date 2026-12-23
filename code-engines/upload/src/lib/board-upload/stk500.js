/**
 * Implementação do protocolo STK500v1 para gravar firmware em bootloaders
 * AVR. Porta de `hub-web/src/_base/lib/stk500.ts`, adaptada para rodar sobre
 * o `WebSerialLink` que este projeto já usa (lib/board-serial/web-serial.js)
 * em vez de uma segunda classe de transporte serial separada.
 */
import {STK, uploadConfig} from './stk500-constants';
import {delay} from './byte-utils';
import uiText from '../ui-text';

const formatPageAddress = address => {
    const msb = Math.floor(address / 256);
    const lsb = address % 256;
    return [lsb, msb]; // Little endian
};

const formatCodeLength = length => {
    const msb = Math.floor(length / 256);
    const lsb = length % 256;
    return [msb, lsb]; // Big endian (STK500: length MSB primeiro)
};

const writeSTKCommands = (link, ...commands) => link.write(new Uint8Array([...commands, STK.CRC_EOP]));

/**
 * Resolve assim que o byte OK (0x10) chegar num chunk de dados, ou rejeita
 * depois de `timeoutMs`.
 * @param {object} link - WebSerialLink já conectado.
 * @param {number} timeoutMs - tempo máximo de espera.
 * @returns {Promise<void>} resolve na sincronização, rejeita no timeout.
 */
const waitForDeviceSync = function (link, timeoutMs = 1000) {
    return new Promise((resolve, reject) => {
        // Objeto compartilhado em vez de duas consts que se referenciam:
        // timer e unsubscribe precisam se cancelar mutuamente, e nenhuma
        // ordem de declaração evita a referência-antes-da-definição das duas.
        const handle = {};
        handle.timer = setTimeout(() => {
            handle.unsubscribe();
            reject(new Error(uiText('Timeout aguardando resposta do dispositivo ({0}ms)', timeoutMs)));
        }, timeoutMs);

        handle.unsubscribe = link.onData(data => {
            if (data.includes(STK.OK)) {
                clearTimeout(handle.timer);
                handle.unsubscribe();
                resolve();
            }
        });
    });
};

const writeCodePage = async (link, code, pageAddress) => {
    await writeSTKCommands(link, STK.LOAD_ADDRESS, ...formatPageAddress(pageAddress));
    await waitForDeviceSync(link);

    const [lenHigh, lenLow] = formatCodeLength(code.length);
    await writeSTKCommands(link, STK.PROG_PAGE, lenHigh, lenLow, 0x46 /* 'F' = flash */, ...code);
    await waitForDeviceSync(link);
};

const loopThroughCodePages = async (link, firmwareBytes, onProgress) => {
    const pageSize = uploadConfig.PAGE_SIZE;
    const totalPages = Math.ceil(firmwareBytes.length / pageSize);
    let currentPage = 0;

    for (let addr = 0; addr < firmwareBytes.length; addr += pageSize) {
        currentPage++;
        if (onProgress && currentPage % 5 === 0) {
            onProgress(Math.round((currentPage / totalPages) * 100));
        }

        const chunk = firmwareBytes.slice(addr, addr + pageSize);

        // Página inteira em 0xFF já está apagada; pular economiza tempo.
        const isEmpty = chunk.every(byte => byte === 0xFF);
        if (isEmpty) continue;

        // LOAD_ADDRESS espera endereço em palavras (16 bits) para a flash.
        const pageAddress = addr / 2;
        await writeCodePage(link, chunk, pageAddress);
    }
};

/**
 * Grava `firmwareBytes` na placa via STK500v1, sobre um WebSerialLink já
 * aberto a 115200 baud. Reseta a placa (pulso de DTR), sincroniza,
 * entra em modo de programação, grava as páginas e sai do modo de programação.
 * @param {object} link - WebSerialLink já conectado a 115200 baud.
 * @param {number[]} firmwareBytes - bytes da flash (ver byte-utils.parseHexFile).
 * @param {?Function} onProgress - chamado com um número 0-100 durante a gravação.
 * @returns {Promise<void>} resolve quando o upload terminar.
 */
export const uploadFirmware = async function (link, firmwareBytes, onProgress) {
    // --- Reset da placa via DTR ---
    try {
        await link.setSignals({dataTerminalReady: false});
        await delay(100);
        await link.setSignals({dataTerminalReady: true});
        await delay(50);
        await link.setSignals({dataTerminalReady: false});
    } catch (error) {
        // Nem toda plataforma expõe os sinais; segue sem o reset por DTR.
    }

    await delay(uploadConfig.BOOTLOADER_START_DELAY);

    // --- Sincronização (handshake) ---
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
    if (!synced) throw new Error(uiText('FALHA DE SINCRONIZAÇÃO: A placa não respondeu.'));

    // --- Gravação ---
    await writeSTKCommands(link, STK.ENTER_PROGMODE);
    await waitForDeviceSync(link);

    await loopThroughCodePages(link, firmwareBytes, onProgress);

    await writeSTKCommands(link, STK.LEAVE_PROGMODE);
    await waitForDeviceSync(link);
};
