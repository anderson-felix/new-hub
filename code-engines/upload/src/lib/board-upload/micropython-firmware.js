/**
 * Garante que o ESP32 conectado está rodando MicroPython antes de qualquer
 * upload de script.
 *
 * Isto existe porque a mesma placa aceita os dois caminhos do Upload Mode: o
 * modo bloco (e o modo texto em MicroPython) grava `main.py` via Raw REPL, mas
 * o modo texto em C++ compila e grava um binário Arduino por cima da flash
 * inteira (ver upload-esp32-sketch.js) — depois disso não há mais MicroPython
 * na placa, e o `main.py` seguinte iria pro vazio. Então, antes de gravar,
 * perguntamos à placa se o REPL responde; se não responder, gravamos o
 * firmware do MicroPython e seguimos.
 */
import {Transport, ESPLoader} from 'esptool-js';
import {delay} from './byte-utils';
import {translateEsptoolError} from './esptool-errors';
import uiText from '../ui-text';

// Binário de release do MicroPython pro ESP32 (micropython.org) começa em
// 0x1000 — ele traz bootloader + partições + app a partir desse offset. É
// diferente do que o arduino-cli devolve em upload-esp32-sketch.js, que já é
// a imagem completa a partir do 0x0.
const FIRMWARE_FLASH_ADDRESS = 0x1000;
const ESP32_ROM_BAUD_RATE = 115200;
const REPL_BAUD_RATE = 115200;

// Um .bin de MicroPython tem ~1,5 MB. Se o servidor devolver um index.html no
// lugar (fallback de SPA, deploy sem o arquivo), é melhor avisar do que gravar
// lixo na flash da placa.
const MIN_FIRMWARE_BYTES = 256 * 1024;

const RECONNECT_DELAY_MS = 500;
// Uma segunda tentativa: a falha mais comum no meio da gravação é a conversa
// sair de sincronia (placa reiniciando, ruído no cabo), e recomeçar do zero -
// com reset e sincronismo novos - costuma passar. Mais que isso só faria a
// pessoa esperar por um problema que é físico.
const FLASH_ATTEMPTS = 2;
// Depois do hard reset o MicroPython ainda leva um tempinho pra subir e
// mostrar o REPL — gravar main.py antes disso não seria ouvido.
const BOOT_DELAY_MS = 2000;

const PROBE_TIMEOUT_MS = 1800;
const PROBE_ATTEMPTS = 2;
const PROMPT = '>>>';
const RAW_REPL_BANNER = 'raw REPL; CTRL-B to exit';
const CTRL_B = '\x02';
const CTRL_C = '\x03';

const textEncoder = new TextEncoder();

// `${ROOT}` cobre o deploy em subpasta (gh-pages); o arquivo vem de
// `static/firmware/` (copiado pra raiz do build - ver webpack.config.js).
const FIRMWARE_URL = process.env.MICROPYTHON_FIRMWARE_URL ||
    `${process.env.ROOT || ''}firmware/esp32-micropython.bin`;

const FIRMWARE_MISSING_MESSAGE = uiText(
    'A placa não está com o MicroPython instalado e o firmware não foi ' +
    'encontrado para gravá-lo automaticamente. Coloque o arquivo .bin do MicroPython em ' +
    '"static/firmware/esp32-micropython.bin" (ou aponte MICROPYTHON_FIRMWARE_URL para ele).'
);

/**
 * Manda um Ctrl+C na porta e espera o prompt do REPL (`>>>`) aparecer.
 * @param {object} link - WebSerialLink já conectado ao ESP32.
 * @returns {Promise<boolean>} `true` se o prompt respondeu dentro do timeout.
 */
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
            if (buffer.includes(PROMPT) || buffer.includes(RAW_REPL_BANNER)) {
                finish(true);
                return;
            }
            // Um sketch C++ tagarela pode despejar muito texto aqui; só o
            // final importa (o prompt viria por último), mas guardamos uma
            // sobra pra não cortar um ">>>" partido entre dois pacotes.
            if (buffer.length > 4096) buffer = buffer.slice(-128);
        });

        timer = setTimeout(() => finish(false), PROBE_TIMEOUT_MS);

        // Ctrl+C duas vezes interrompe um `while True:` em execução, e Ctrl+B
        // garante saída caso a placa tenha ficado presa em Raw REPL.
        (async () => {
            try {
                await link.write(textEncoder.encode(`\r${CTRL_C}${CTRL_C}`));
                await delay(200);
                if (settled) return;
                await link.write(textEncoder.encode(`\r${CTRL_B}`));
                await delay(100);
                if (settled) return;
                await link.write(textEncoder.encode('\r\n'));
            } catch (e) {
                finish(false);
            }
        })();
    });
};

/**
 * Descobre se a placa conectada está rodando MicroPython.
 * @param {object} link - WebSerialLink já conectado ao ESP32 (115200).
 * @returns {Promise<boolean>} `true` se o REPL do MicroPython respondeu.
 */
export const detectMicroPython = async function (link) {
    for (let attempt = 0; attempt < PROBE_ATTEMPTS; attempt++) {
        if (await probeOnce(link)) return true;
    }
    return false;
};

/**
 * Aguarda o MicroPython terminar o boot (inclusive formatação LittleFS no 1º boot) até responder ao REPL.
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
    throw new Error(uiText('O MicroPython foi gravado, mas a placa não respondeu após reiniciar.'));
};

/**
 * Uma tentativa de gravação: abre a porta pelo esptool, grava e reinicia.
 * @param {object} port - a porta serial (já solta pelo WebSerialLink).
 * @param {Uint8Array} firmwareBytes - imagem a gravar.
 * @param {function} [onProgress] - percentual gravado (0-100).
 * @param {boolean} compress - gravar comprimido (rápido) ou não (resistente).
 * @returns {Promise<void>} resolve com a placa reiniciada.
 */
const closePortSafely = async function (port) {
    if (!port) return;
    const deadline = Date.now() + 1500;
    while (((port.readable && port.readable.locked) || (port.writable && port.writable.locked)) &&
        Date.now() < deadline) {
        await delay(25);
    }
    if (port.readable || port.writable) {
        try {
            await port.close();
        } catch (error) {
            // Ignora se já fechada pelo navegador/driver
        }
        await delay(100);
    }
};

const flashOnce = async function (port, firmwareBytes, onProgress, compress) {
    await closePortSafely(port);
    const transport = new Transport(port, true);
    const esploader = new ESPLoader({transport, baudrate: ESP32_ROM_BAUD_RATE});

    try {
        await esploader.main();
        // O que sobrou na entrada é lixo da sessão anterior (o REPL do
        // MicroPython respondendo ao Ctrl+C da detecção, ou o programa antigo
        // imprimindo) e seria lido como se fosse resposta do bootloader.
        transport.flushInput();
        await esploader.writeFlash({
            fileArray: [{data: firmwareBytes, address: FIRMWARE_FLASH_ADDRESS}],
            // 'keep' nos três: o .bin oficial do MicroPython já traz no
            // cabeçalho o modo, a frequência e o tamanho certos pro chip.
            // Forçar valores nossos (dio/40m/4MB) reescreveria esse cabeçalho
            // e quebraria em módulo que não tenha exatamente isso.
            flashMode: 'keep',
            flashFreq: 'keep',
            flashSize: 'keep',
            // A flash pode estar com um binário Arduino inteiro por cima, e
            // sobras dele no sistema de arquivos deixariam o MicroPython subir
            // quebrado.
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
            // porta já solta pelo próprio esptool
        }
    }
};

/**
 * Baixa o firmware do MicroPython e grava na placa via esptool, deixando a
 * porta reconectada no baud do REPL ao final.
 * @param {object} link - WebSerialLink conectado (será reaberto ao final).
 * @param {function} [onProgress] - recebe o percentual gravado (0-100).
 * @returns {Promise<void>} resolve quando a placa reiniciar com MicroPython.
 */
export const flashMicroPythonFirmware = async function (link, onProgress) {
    // eslint-disable-next-line no-console
    console.info('[ESP32/CodeHub] baixando firmware MicroPython de:', FIRMWARE_URL);
    let response;
    try {
        response = await fetch(FIRMWARE_URL);
    } catch (error) {
        throw new Error(FIRMWARE_MISSING_MESSAGE);
    }
    if (!response.ok) throw new Error(FIRMWARE_MISSING_MESSAGE);

    const firmwareBytes = new Uint8Array(await response.arrayBuffer());
    if (firmwareBytes.length < MIN_FIRMWARE_BYTES) throw new Error(FIRMWARE_MISSING_MESSAGE);

    // Mesmo pulo-do-gato de upload-esp32-sketch.js: o esptool-js precisa da
    // porta só pra ele (reset via DTR/RTS pro bootloader da ROM), então a
    // referência é guardada antes de soltar o link.
    const port = link.port;
    await link.disconnect();
    await delay(150);

    let lastError = null;
    for (let attempt = 0; attempt < FLASH_ATTEMPTS; attempt++) {
        try {
            // A primeira tentativa vai comprimida (bem mais rápida). Se ela
            // falhar, a segunda vai SEM compressão: o caminho comprimido tem
            // comandos a mais ("entrar/sair do modo comprimido") e blocos
            // maiores, e é justamente neles que a conversa desanda quando a
            // ligação está instável. Sem compressão demora mais, mas é o
            // caminho mais simples que o bootloader tem.
            await flashOnce(port, firmwareBytes, onProgress, attempt === 0);
            lastError = null;
            break;
        } catch (error) {
            // eslint-disable-next-line no-console
            console.warn(`[ESP32/CodeHub] tentativa ${attempt + 1} de gravação falhou:`, error);
            lastError = error;
            if (attempt < FLASH_ATTEMPTS - 1) {
                // Um respiro antes de tentar de novo: a placa acabou de ser
                // resetada pelo erro e precisa voltar a atender.
                await delay(RECONNECT_DELAY_MS * 2);
            }
        }
    }

    await delay(RECONNECT_DELAY_MS);
    await link.connect(port, {baudRate: REPL_BAUD_RATE});
    await link.setSignals({dataTerminalReady: false, requestToSend: false});

    if (lastError) {
        throw new Error(translateEsptoolError(
            lastError instanceof Error ? lastError.message : String(lastError)
        ));
    }

    // eslint-disable-next-line no-console
    console.info('[ESP32/CodeHub] aguardando boot MicroPython...');
    await waitForMicroPythonRepl(link, 12000);
};

/**
 * Verifica o firmware da placa e grava o MicroPython se ele não estiver lá.
 * Chamado antes de todo upload de script (modo bloco e modo texto em
 * MicroPython) — ver upload-micropython.js.
 * @param {object} link - WebSerialLink já conectado ao ESP32.
 * @param {object} callbacks - `{onPhaseChange, onProgress}`. `onPhaseChange`
 *   recebe 'firmware' enquanto o firmware está sendo gravado; `onProgress`
 *   recebe o percentual (0-100).
 * @returns {Promise<boolean>} `true` se precisou gravar o firmware.
 */
export const ensureMicroPython = async function (link, callbacks = {}) {
    const {onPhaseChange, onProgress} = callbacks;

    if (await detectMicroPython(link)) return false;

    if (onPhaseChange) onPhaseChange('firmware');
    if (onProgress) onProgress(0);
    await flashMicroPythonFirmware(link, onProgress);
    if (onProgress) onProgress(null);
    return true;
};
