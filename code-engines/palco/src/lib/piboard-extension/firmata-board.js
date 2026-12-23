/**
 * Camada Firmata da extensão PiBoard.
 *
 * Fala o protocolo Firmata por cima de um transporte serial, mas o motivo real
 * deste arquivo existir é o controle de fluxo: o Arduino tem MUITO pouca
 * memória e é fácil o editor falar mais rápido do que a placa consegue ouvir.
 *
 * ── O problema ────────────────────────────────────────────────────────────
 *
 * Um ATmega328P (Uno/Nano) tem 2 KB de RAM e o buffer de recepção da serial
 * ocupa apenas 64 bytes (`SERIAL_RX_BUFFER_SIZE`). Esse buffer é um anel: se
 * chegarem bytes enquanto ele está cheio, os bytes novos são DESCARTADOS em
 * silêncio. Não há erro, não há aviso — o comando simplesmente some, e o pior
 * caso é perder o meio de um pacote, o que dessincroniza o parser da placa e
 * faz o Firmata interpretar dados como comandos.
 *
 * Ele enche por dois motivos:
 *
 *  1. Volume. Um bloco dentro de "sempre" roda ~30x por segundo. Cada comando
 *     Firmata tem 3 bytes; alguns blocos (motor com PWM) mandam 6. Um projeto
 *     com poucos blocos já passa de 500 bytes/s.
 *  2. Bloqueio. O sketch só esvazia o buffer quando o `loop()` roda. Um
 *     `pulseIn()` do HC-SR04 trava o `loop()` por até ~30 ms — e a 57600 baud
 *     chegam ~170 bytes nesse intervalo, quase três vezes o buffer inteiro.
 *
 * ── O tratamento ──────────────────────────────────────────────────────────
 *
 * Quatro camadas, da mais barata para a mais cara:
 *
 *  1. NÃO ENVIAR (`_lastSent`): comando idêntico ao último enviado para o mesmo
 *     destino é descartado. Um "sempre → ligar pino 13" vira 1 comando no
 *     total, não 30 por segundo. É de longe o maior ganho.
 *  2. COALESCER (`_pendingByKey`): se um comando para o mesmo destino ainda
 *     está na fila, ele é SUBSTITUÍDO em vez de enfileirado. A fila não cresce
 *     com o tempo — vale sempre o valor mais recente, que é o que o usuário
 *     quer ver na placa.
 *  3. RITMAR (`_credits`): um token bucket dimensionado pelo buffer da placa
 *     garante que, mesmo com o `loop()` travado no pior caso, o que está "em
 *     voo" nunca ultrapassa 64 bytes.
 *  4. SEGURAR O SCRIPT: todo comando devolve uma Promise que só resolve quando
 *     os bytes saíram de fato. O sequenciador do Scratch cede a thread nesse
 *     ponto, então um script que abusa desacelera sozinho em vez de encher uma
 *     fila infinita na memória do navegador.
 *
 * Na entrada existe o problema espelhado: a versão antiga acumulava tudo num
 * array e, ao passar de 2048 bytes, jogava o array inteiro fora — perdendo
 * pacotes válidos e a sincronia junto. Aqui a leitura é uma máquina de estados
 * byte a byte com resync: nada é acumulado além do pacote em andamento, e um
 * byte inesperado descarta só ele mesmo.
 */

import {SerialStatus} from '../board-serial/web-serial';
import uiText from '../ui-text';

// ── Protocolo Firmata ───────────────────────────────────────────────────────
const DIGITAL_MESSAGE = 0x90; // | porta
const ANALOG_MESSAGE = 0xe0; // | pino
const REPORT_ANALOG = 0xc0; // | pino
const REPORT_DIGITAL = 0xd0; // | porta
const SET_PIN_MODE = 0xf4;
const REPORT_VERSION = 0xf9;
const SYSTEM_RESET = 0xff;
const START_SYSEX = 0xf0;
const END_SYSEX = 0xf7;
const SAMPLING_INTERVAL = 0x7a;
const REPORT_FIRMWARE = 0x79;
const PING_SYSEX = 0x62; // HC-SR04 (PingFirmata)

const PIN_MODE_INPUT = 0x00;
const PIN_MODE_OUTPUT = 0x01;
const PIN_MODE_PWM = 0x03;
const PIN_MODE_SERVO = 0x04;
const PIN_MODE_PULLUP = 0x0b;

// ── Limites de memória da placa ─────────────────────────────────────────────

/** `SERIAL_RX_BUFFER_SIZE` do ATmega328P. É este o número que não pode estourar. */
const RX_BUFFER_BYTES = 64;

/**
 * Rajada máxima: metade do buffer. A outra metade fica de folga para o que
 * chegar enquanto o `loop()` estiver ocupado.
 */
const MAX_BURST_BYTES = RX_BUFFER_BYTES / 2;

/**
 * Quanto tempo assumimos que o `loop()` pode ficar sem ler a serial.
 * Sem ultrassônico o sketch é rápido; com ele, `pulseIn()` trava até ~30 ms.
 */
const IDLE_STALL_MS = 8;
const PING_STALL_MS = 40;

/** Depois deste tempo sem ping voltamos ao ritmo rápido. */
const PING_ACTIVE_WINDOW_MS = 1000;

/**
 * Com coalescência a fila é limitada pelo número de destinos distintos
 * (~dezenas), e um script que espera seus comandos nunca chega perto disso.
 * Passar deste ponto quer dizer que o projeto está pedindo mais do que a placa
 * aguenta: avisamos, mas continuamos enfileirando — descartar um comando no
 * meio deixaria a placa num estado que o usuário não pediu, que é exatamente o
 * problema que estamos resolvendo.
 */
const QUEUE_WARN_THRESHOLD = 96;

/**
 * Último recurso, só para não vazar memória do navegador se algo entrar em
 * fuga. Chegar aqui é bug, e o descarte é ruidoso.
 */
const QUEUE_HARD_LIMIT = 2000;

/** Tamanho máximo de um sysex de entrada; acima disso é ruído, não pacote. */
const MAX_SYSEX_BYTES = 64;

/** Intervalo de amostragem do Firmata. O padrão (19 ms) gera tráfego demais. */
const DEFAULT_SAMPLING_INTERVAL_MS = 50;

/** Reportagem analógica de pinos não lidos há este tempo é desligada. */
const ANALOG_REPORT_IDLE_MS = 3000;
const JANITOR_INTERVAL_MS = 2000;

/** Um ping bloqueia o sketch; não faz sentido pedir mais rápido que isso. */
const MIN_PING_INTERVAL_MS = 60;
const PING_RESPONSE_TIMEOUT_MS = 120;

/**
 * Tempo máximo esperando o `REPORT_VERSION` que o Firmata anuncia sozinho ao
 * iniciar. O bootloader do Arduino leva ~1,5 s e engole tudo que chegar antes.
 */
const BOOT_ANNOUNCE_TIMEOUT_MS = 3000;

/**
 * Passado o anúncio, PERGUNTAMOS a versão em vez de desistir: nem todo sketch
 * fala ao iniciar, mas todo Firmata de verdade responde a um `REPORT_VERSION`.
 * A resposta é imediata (não depende de boot), daí a janela curta.
 */
const VERSION_QUERY_TIMEOUT_MS = 500;
const VERSION_QUERY_ATTEMPTS = 3;

const WARNING_THROTTLE_MS = 5000;

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// ── Parser de entrada ───────────────────────────────────────────────────────

const PARSE_IDLE = 0;
const PARSE_DATA = 1;
const PARSE_SYSEX = 2;

class FirmataBoard {
    /**
     * @param {object} link - transporte serial (`WebSerialLink`).
     */
    constructor (link) {
        this.link = link;

        // Estado espelhado da placa.
        this.digitalStates = {}; // pino -> 0|1
        this.analogStates = {}; // canal analógico -> 0..1023
        this.ultrasonicStates = {}; // pino de eco -> cm

        this.ready = false;

        // ── Saída ───────────────────────────────────────────────────────────
        this._queue = [];
        this._pendingByKey = new Map();
        this._lastSent = new Map();
        this._pinModes = new Map();
        this._reportingDigital = new Set();
        this._reportingAnalog = new Set();
        // Portas das quais a placa já mandou pelo menos um relatório. Sem isto
        // não dá para distinguir "pino em nível baixo" de "ainda não sei".
        this._digitalReported = new Set();
        this._pumping = false;
        this._credits = MAX_BURST_BYTES;
        this._creditsAt = Date.now();
        this._lastPingAt = 0;

        // ── Entrada ─────────────────────────────────────────────────────────
        this._parseState = PARSE_IDLE;
        this._parseCommand = 0;
        this._parseData = [];
        this._parseExpected = 0;
        this._sysex = [];

        this._analogLastRead = new Map();
        this._pendingPings = new Map();
        this._janitorTimer = null;
        this._lastWarningAt = 0;
        this._onWarning = null;

        this.stats = {
            bytesSent: 0,
            framesSent: 0,
            framesDeduped: 0,
            framesCoalesced: 0,
            framesDropped: 0,
            bytesDiscarded: 0,
            sysexAborted: 0
        };

        this._unsubscribeData = link.onData(data => this._onData(data));
        this._unsubscribeStatus = link.onStatusChange(status => {
            if (status !== SerialStatus.CONNECTED) this._handleDisconnected();
        });
    }

    get isConnected () {
        return this.link.isConnected;
    }

    /**
     * Registra um callback para avisos de saturação do enlace.
     * @param {Function} callback - recebe `(mensagem, stats)`.
     */
    onWarning (callback) {
        this._onWarning = callback;
    }

    _warn (message) {
        const now = Date.now();
        if (now - this._lastWarningAt < WARNING_THROTTLE_MS) return;
        this._lastWarningAt = now;
        // eslint-disable-next-line no-console
        console.warn(`[PiBoard] ${message}`, this.stats);
        if (this._onWarning) this._onWarning(message, this.stats);
    }

    // ── Ciclo de vida ───────────────────────────────────────────────────────

    /**
     * Sincroniza com a placa depois que a porta abriu: espera o boot, zera o
     * estado dos dois lados e reduz a taxa de amostragem.
     * @returns {Promise<void>} resolve quando a placa está pronta para comandos.
     * @throws {Error} `BOARD_NOT_RESPONDING` se a placa nunca responder.
     */
    async handshake () {
        this._resetLocalState();
        await this._waitForBoard();

        await this.send([SYSTEM_RESET], {priority: true});
        await this.setSamplingInterval(DEFAULT_SAMPLING_INTERVAL_MS);

        this.ready = true;
        this._startJanitor();
    }

    /**
     * Espera a placa provar que fala Firmata — e FALHA se ela não provar.
     *
     * Abrir a porta puxa DTR e reseta o Arduino; o bootloader leva ~1,5 s e
     * engole tudo que chegar antes, então primeiro esperamos o REPORT_VERSION
     * que o Firmata anuncia ao iniciar. Se ele não vier, perguntamos.
     *
     * A parte que importa é o `throw` no fim. Antes, o teto de espera era
     * tratado como sucesso: a conexão era dada como boa sem que um único byte
     * tivesse chegado da placa. Como o Firmata é de mão única (ninguém
     * confirma comando nenhum), qualquer problema no enlace — baud errado,
     * sketch que não é Firmata, cabo só com alimentação — aparecia como
     * "Placa conectada!" seguido de blocos que não fazem absolutamente nada,
     * sem nenhuma pista do motivo. Silêncio da placa agora é erro de conexão.
     *
     * @returns {Promise<void>} resolve quando a placa respondeu.
     */
    async _waitForBoard () {
        if (await this._waitForBoardSignal(BOOT_ANNOUNCE_TIMEOUT_MS)) return;

        for (let attempt = 0; attempt < VERSION_QUERY_ATTEMPTS; attempt++) {
            await this.send([REPORT_VERSION], {priority: true});
            if (await this._waitForBoardSignal(VERSION_QUERY_TIMEOUT_MS)) return;
        }

        const error = new Error('BOARD_NOT_RESPONDING');
        error.name = 'BoardNotRespondingError';
        throw error;
    }

    /**
     * @param {number} timeoutMs - quanto esperar por um sinal da placa.
     * @returns {Promise<boolean>} verdadeiro se a placa respondeu a tempo.
     */
    _waitForBoardSignal (timeoutMs) {
        return new Promise(resolve => {
            let timer = null;
            const finish = answered => {
                if (timer === null) return;
                clearTimeout(timer);
                timer = null;
                this._onBootSignal = null;
                resolve(answered);
            };
            timer = setTimeout(() => finish(false), timeoutMs);
            this._onBootSignal = () => finish(true);
        });
    }

    _resetLocalState () {
        this.digitalStates = {};
        this.analogStates = {};
        this.ultrasonicStates = {};
        this._lastSent.clear();
        this._pinModes.clear();
        this._reportingDigital.clear();
        this._reportingAnalog.clear();
        this._digitalReported.clear();
        this._analogLastRead.clear();
        this._credits = MAX_BURST_BYTES;
        this._creditsAt = Date.now();
        this._parseState = PARSE_IDLE;
        this._parseData = [];
        this._sysex = [];
    }

    _handleDisconnected () {
        this.ready = false;
        this._stopJanitor();
        // Ninguém mais vai ler estes comandos: resolve as promises pendentes
        // para não travar scripts do Scratch esperando por eles.
        const pending = this._queue.splice(0, this._queue.length);
        this._pendingByKey.clear();
        pending.forEach(entry => entry.resolve());
        this._pendingPings.forEach(pending2 => pending2.resolve(0));
        this._pendingPings.clear();
    }

    /**
     * Desliga tudo o que estiver ligado e para de receber relatórios.
     * Chamado no "parar tudo" para a placa não continuar rodando sozinha.
     * @returns {Promise<void>} resolve quando os comandos foram enviados.
     */
    async allOff () {
        if (!this.isConnected) return;

        const outputs = [];
        this._pinModes.forEach((mode, pin) => {
            if (mode === PIN_MODE_OUTPUT || mode === PIN_MODE_PWM) outputs.push(pin);
        });
        for (const pin of outputs) {
            if (this._pinModes.get(pin) === PIN_MODE_PWM) {
                await this.setPwm(pin, 0);
            } else {
                await this.setDigital(pin, 0);
            }
        }
        for (const port of Array.from(this._reportingDigital)) {
            await this._setDigitalReporting(port, false);
        }
        for (const channel of Array.from(this._reportingAnalog)) {
            await this._setAnalogReporting(channel, false);
        }
    }

    dispose () {
        this._stopJanitor();
        if (this._unsubscribeData) this._unsubscribeData();
        if (this._unsubscribeStatus) this._unsubscribeStatus();
    }

    // ── Escrita: dedupe, coalescência e ritmo ───────────────────────────────

    /**
     * Enfileira um pacote Firmata.
     *
     * @param {Array<number>} bytes - bytes do pacote.
     * @param {object} [options] - opções.
     * @param {string} [options.key] - identifica o destino do comando. Dois
     *   pacotes com a mesma chave são intercambiáveis: o mais novo substitui o
     *   antigo na fila e um repetido idêntico nem chega a ser enviado.
     * @param {boolean} [options.priority] - ignora dedupe (reset, handshake).
     * @returns {Promise<void>} resolve quando os bytes foram escritos na porta.
     */
    send (bytes, options = {}) {
        if (!this.isConnected) return Promise.resolve();

        const {key, priority} = options;

        if (key && !priority) {
            const signature = bytes.join(',');

            // 1. Já mandamos exatamente isto e nada mudou desde então.
            if (this._lastSent.get(key) === signature && !this._pendingByKey.has(key)) {
                this.stats.framesDeduped++;
                return Promise.resolve();
            }

            // 2. Ainda há um comando para o mesmo destino na fila: troca o
            //    conteúdo dele. Quem estava esperando continua esperando a
            //    mesma promise — o efeito na placa é o do valor mais recente.
            const pending = this._pendingByKey.get(key);
            if (pending) {
                pending.bytes = bytes;
                pending.signature = signature;
                this.stats.framesCoalesced++;
                return pending.promise;
            }
        }

        if (this._queue.length >= QUEUE_HARD_LIMIT) {
            this.stats.framesDropped++;
            this._warn(
                'Fila de comandos estourou o limite e comandos estão sendo descartados. ' +
                'Isto não deveria acontecer — reporte o projeto que causou.'
            );
            return Promise.resolve();
        }

        if (this._queue.length >= QUEUE_WARN_THRESHOLD) {
            this._warn(
                'A placa não consegue acompanhar o ritmo dos blocos. Os comandos ' +
                'continuam sendo enviados, mas com atraso: reduza a quantidade de ' +
                'blocos de placa dentro de laços "sempre".'
            );
        }

        const entry = {
            bytes,
            key: key || null,
            signature: key ? bytes.join(',') : null,
            resolve: null
        };
        entry.promise = new Promise(resolve => {
            entry.resolve = resolve;
        });

        this._queue.push(entry);
        if (entry.key) this._pendingByKey.set(entry.key, entry);
        this._pump();

        return entry.promise;
    }

    /**
     * Bytes por segundo que a placa consegue absorver com folga.
     *
     * Não é o baud rate: o gargalo é o `loop()` do sketch, não o fio. Mandamos
     * no máximo meio buffer por janela de travamento, de modo que mesmo se o
     * sketch parar de ler durante o pior caso, o buffer não transborda.
     * @returns {number} bytes por segundo.
     */
    _safeBytesPerSecond () {
        const pingActive = Date.now() - this._lastPingAt < PING_ACTIVE_WINDOW_MS;
        const stallMs = pingActive ? PING_STALL_MS : IDLE_STALL_MS;
        const byLoop = (MAX_BURST_BYTES * 1000) / stallMs;
        const byBaud = this.link.baudRate / 10; // 8N1 = 10 bits por byte
        return Math.min(byLoop, byBaud);
    }

    _refillCredits () {
        const now = Date.now();
        const elapsed = (now - this._creditsAt) / 1000;
        this._creditsAt = now;
        this._credits = Math.min(
            MAX_BURST_BYTES,
            this._credits + (elapsed * this._safeBytesPerSecond())
        );
    }

    _pump () {
        if (this._pumping) return;
        this._pumping = true;
        this._pumpLoop().finally(() => {
            this._pumping = false;
            // Algo entrou na fila enquanto o loop encerrava.
            if (this._queue.length) this._pump();
        });
    }

    async _pumpLoop () {
        while (this._queue.length) {
            if (!this.isConnected) {
                this._handleDisconnected();
                return;
            }

            this._refillCredits();

            const head = this._queue[0];
            // Um pacote maior que a rajada nunca caberia; deixamos passar com o
            // bucket cheio, que é o mais devagar que conseguimos ser.
            const needed = Math.min(head.bytes.length, MAX_BURST_BYTES);
            if (this._credits < needed) {
                const missing = needed - this._credits;
                await delay(Math.max(1, Math.ceil((missing * 1000) / this._safeBytesPerSecond())));
                continue;
            }

            // Junta o que couber no crédito atual numa única escrita: mesmo
            // número de bytes para a placa, menos transações USB.
            const batch = [];
            const sent = [];
            let budget = this._credits;
            while (this._queue.length) {
                const next = this._queue[0];
                if (sent.length && next.bytes.length > budget) break;
                this._queue.shift();
                if (next.key && this._pendingByKey.get(next.key) === next) {
                    this._pendingByKey.delete(next.key);
                }
                batch.push(...next.bytes);
                budget -= next.bytes.length;
                sent.push(next);
            }
            this._credits = Math.max(0, budget);

            try {
                await this.link.write(new Uint8Array(batch));
                this.stats.bytesSent += batch.length;
                this.stats.framesSent += sent.length;
                sent.forEach(entry => {
                    if (entry.key) this._lastSent.set(entry.key, entry.signature);
                    entry.resolve();
                });
            } catch (error) {
                // Escrita falhou: o estado da placa não é mais o que pensamos.
                this._lastSent.clear();
                sent.forEach(entry => entry.resolve());
                this._warn(uiText('Falha ao escrever na porta serial: {0}', error.message));
            }
        }
    }

    // ── Configuração de pinos ───────────────────────────────────────────────

    /**
     * Estes três métodos são deliberadamente SÍNCRONOS até o `send`.
     *
     * `send` já enfileira na hora e devolve uma promise, então enfileirar o
     * modo do pino e o valor no mesmo passo síncrono garante que eles saiam
     * nessa ordem. Se fossem `await`ados, a primeira chamada a um pino (a única
     * que configura o modo) esperaria uma escrita real enquanto as chamadas
     * seguintes — que já encontram o modo pronto — passariam na frente, e o
     * valor mais antigo acabaria sobrescrevendo o mais novo na placa.
     *
     * @param {number} pin - número do pino.
     * @param {number} mode - constante de modo do Firmata.
     * @returns {Promise<void>} resolve quando o modo foi enviado.
     */
    _ensurePinMode (pin, mode) {
        if (this._pinModes.get(pin) === mode) return Promise.resolve();
        this._pinModes.set(pin, mode);

        const port = Math.floor(pin / 8);
        // Trocar de modo invalida o último valor enviado para aquele pino.
        this._lastSent.delete(`d:${port}`);
        this._lastSent.delete(`a:${pin}`);

        // E fecha a coalescência dos comandos que já estão na fila para este
        // pino. Coalescer atualiza um pacote NO LUGAR dele na fila; se um
        // pacote de valor anterior a esta troca de modo absorvesse um valor
        // posterior, o valor chegaria à placa antes do modo estar configurado
        // — e o Firmata trataria a escrita como "ligar pull-up" numa entrada.
        // Os pacotes continuam na fila e são enviados; só deixam de servir de
        // destino para novas coalescências.
        this._pendingByKey.delete(`mode:${pin}`);
        this._pendingByKey.delete(`d:${port}`);
        this._pendingByKey.delete(`a:${pin}`);

        return this.send([SET_PIN_MODE, pin, mode], {key: `mode:${pin}`});
    }

    _setDigitalReporting (port, enabled) {
        if (enabled === this._reportingDigital.has(port)) return Promise.resolve();
        if (enabled) {
            this._reportingDigital.add(port);
        } else {
            this._reportingDigital.delete(port);
        }
        return this.send([REPORT_DIGITAL | port, enabled ? 1 : 0], {key: `rd:${port}`});
    }

    _setAnalogReporting (channel, enabled) {
        if (enabled === this._reportingAnalog.has(channel)) return Promise.resolve();
        if (enabled) {
            this._reportingAnalog.add(channel);
        } else {
            this._reportingAnalog.delete(channel);
            delete this.analogStates[channel];
        }
        return this.send([REPORT_ANALOG | channel, enabled ? 1 : 0], {key: `ra:${channel}`});
    }

    /**
     * Define de quanto em quanto tempo a placa reporta entradas.
     * @param {number} ms - intervalo em milissegundos (10 a 1000).
     * @returns {Promise<void>} resolve quando o comando foi enviado.
     */
    setSamplingInterval (ms) {
        const value = Math.max(10, Math.min(1000, Math.round(ms)));
        return this.send(
            [START_SYSEX, SAMPLING_INTERVAL, value & 0x7f, (value >> 7) & 0x7f, END_SYSEX],
            {key: 'sampling'}
        );
    }

    /**
     * Desliga a reportagem de pinos analógicos que ninguém está lendo.
     * Cada pino reportando é tráfego constante nos dois sentidos; um projeto
     * que leu A0 uma vez não precisa continuar recebendo A0 para sempre.
     */
    _startJanitor () {
        this._stopJanitor();
        this._janitorTimer = setInterval(() => {
            const now = Date.now();
            this._reportingAnalog.forEach(channel => {
                const lastRead = this._analogLastRead.get(channel) || 0;
                if (now - lastRead > ANALOG_REPORT_IDLE_MS) {
                    this._setAnalogReporting(channel, false);
                }
            });
        }, JANITOR_INTERVAL_MS);
    }

    _stopJanitor () {
        if (this._janitorTimer) {
            clearInterval(this._janitorTimer);
            this._janitorTimer = null;
        }
    }

    // ── API pública de I/O ──────────────────────────────────────────────────

    /**
     * Lê o estado de um pino digital a partir do espelho local.
     * @param {number|string} pin - número do pino.
     * @returns {boolean} verdadeiro se o pino está em nível alto.
     */
    getDigital (pin) {
        const pino = parseInt(pin, 10);
        const mode = this._pinModes.get(pino);
        if (mode !== PIN_MODE_INPUT && mode !== PIN_MODE_PULLUP) {
            this._ensurePinMode(pino, PIN_MODE_INPUT);
        }
        this._setDigitalReporting(Math.floor(pino / 8), true);
        return this.digitalStates[pino] === 1;
    }

    /**
     * Se a placa já reportou a porta deste pino pelo menos uma vez.
     *
     * O espelho local começa vazio, e `getDigital` traduz "não sei" para
     * `false` — o que é a resposta certa para uma leitura comum, mas é a
     * resposta ERRADA depois de invertida. Uma entrada com pull-up é ativa em
     * nível baixo, então quem inverte precisa saber a diferença entre "a placa
     * disse que está em nível baixo" e "a placa ainda não disse nada".
     *
     * @param {number|string} pin - número do pino.
     * @returns {boolean} verdadeiro se já houve leitura real desta porta.
     */
    isDigitalKnown (pin) {
        const pino = parseInt(pin, 10);
        return this._digitalReported.has(Math.floor(pino / 8));
    }

    /**
     * Coloca o pino em INPUT_PULLUP (usado pelo botão da placa).
     * @param {number|string} pin - número do pino.
     * @returns {Promise<void>} resolve quando o modo foi enviado.
     */
    setPullup (pin) {
        const pino = parseInt(pin, 10);
        this._ensurePinMode(pino, PIN_MODE_PULLUP);
        return this._setDigitalReporting(Math.floor(pino / 8), true);
    }

    /**
     * Escreve nível alto/baixo num pino digital.
     * @param {number|string} pin - número do pino.
     * @param {boolean|number} value - estado desejado.
     * @returns {Promise<void>} resolve quando os bytes saíram para a placa.
     */
    setDigital (pin, value) {
        const pino = parseInt(pin, 10);
        const level = value === true || value === 1 ? 1 : 0;

        this._ensurePinMode(pino, PIN_MODE_OUTPUT);
        this.digitalStates[pino] = level;

        const port = Math.floor(pino / 8);
        let mask = 0;
        for (let i = 0; i < 8; i++) {
            const p = (port * 8) + i;
            // No Firmata, escrever HIGH num pino de ENTRADA liga o pull-up.
            // Só entram na máscara os pinos que são de fato saídas.
            if (this.digitalStates[p] === 1 && this._pinModes.get(p) === PIN_MODE_OUTPUT) {
                mask |= 1 << i;
            }
        }

        // Chave por PORTA, não por pino: a mensagem carrega os 8 pinos de uma
        // vez, então dois pinos da mesma porta escritos em sequência viram uma
        // mensagem só (é o caso dos blocos de motor, que mexem em dois pinos).
        return this.send(
            [DIGITAL_MESSAGE | port, mask & 0x7f, (mask >> 7) & 0x7f],
            {key: `d:${port}`}
        );
    }

    /**
     * Escreve um valor PWM (0-255) num pino.
     * @param {number|string} pin - número do pino.
     * @param {number} value - valor PWM.
     * @returns {Promise<void>} resolve quando os bytes saíram para a placa.
     */
    setPwm (pin, value) {
        const pino = parseInt(pin, 10);
        const level = Math.max(0, Math.min(255, Math.round(value) || 0));
        this._ensurePinMode(pino, PIN_MODE_PWM);
        this.digitalStates[pino] = level > 0 ? 1 : 0;
        return this.send(
            [ANALOG_MESSAGE | (pino & 0x0f), level & 0x7f, (level >> 7) & 0x7f],
            {key: `a:${pino}`}
        );
    }

    /**
     * Move um servo para o ângulo indicado.
     * @param {number|string} pin - número do pino.
     * @param {number} degree - ângulo de 0 a 180.
     * @returns {Promise<void>} resolve quando os bytes saíram para a placa.
     */
    setServo (pin, degree) {
        const pino = parseInt(pin, 10);
        const angle = Math.max(0, Math.min(180, Math.round(degree) || 0));
        this._ensurePinMode(pino, PIN_MODE_SERVO);
        return this.send(
            [ANALOG_MESSAGE | (pino & 0x0f), angle & 0x7f, (angle >> 7) & 0x7f],
            {key: `a:${pino}`}
        );
    }

    /**
     * Lê um canal analógico a partir do espelho local.
     * @param {number|string} pin - canal (0-7) ou rótulo ("A0").
     * @returns {number} último valor recebido, de 0 a 1023.
     */
    getAnalog (pin) {
        const channel = typeof pin === 'string' && pin.toUpperCase().startsWith('A') ?
            parseInt(pin.substring(1), 10) :
            parseInt(pin, 10);
        this._analogLastRead.set(channel, Date.now());
        this._setAnalogReporting(channel, true);
        return this.analogStates[channel] || 0;
    }

    /**
     * Mede distância com um HC-SR04 (sysex 0x62 do PingFirmata).
     *
     * Um ping trava o `loop()` do sketch por até ~30 ms, então nunca há mais de
     * uma medição em voo por par de pinos e há um intervalo mínimo entre elas.
     * Enquanto isso, devolvemos a última leitura conhecida.
     *
     * @param {number|string} trigPin - pino de trigger.
     * @param {number|string} echoPin - pino de eco.
     * @returns {Promise<number>} distância em centímetros.
     */
    async getUltrasonic (trigPin, echoPin) {
        const trig = parseInt(trigPin, 10);
        const echo = parseInt(echoPin, 10);
        const key = `${trig}:${echo}`;

        const inFlight = this._pendingPings.get(key);
        if (inFlight) return inFlight.promise;

        const last = this._lastPingAt;
        if (Date.now() - last < MIN_PING_INTERVAL_MS) {
            return this.ultrasonicStates[echo] || 0;
        }

        this._lastPingAt = Date.now();

        let resolvePing;
        const promise = new Promise(resolve => {
            resolvePing = resolve;
        });
        const pending = {
            echo,
            promise,
            resolve: value => {
                if (this._pendingPings.get(key) === pending) this._pendingPings.delete(key);
                resolvePing(value);
            }
        };
        this._pendingPings.set(key, pending);

        setTimeout(() => pending.resolve(this.ultrasonicStates[echo] || 0), PING_RESPONSE_TIMEOUT_MS);

        await this.send([START_SYSEX, PING_SYSEX, trig, echo, END_SYSEX], {key: `ping:${key}`});
        return promise;
    }

    // ── Leitura: máquina de estados com resync ──────────────────────────────

    _onData (bytes) {
        for (let i = 0; i < bytes.length; i++) {
            this._parseByte(bytes[i]);
        }
    }

    _parseByte (byte) {
        if (this._parseState === PARSE_SYSEX) {
            if (byte === END_SYSEX) {
                this._handleSysex(this._sysex);
                this._sysex = [];
                this._parseState = PARSE_IDLE;
            } else if (this._sysex.length >= MAX_SYSEX_BYTES) {
                // Sem END_SYSEX à vista: é lixo. Aborta só este pacote em vez
                // de deixar o buffer crescer (era o que estourava antes).
                this.stats.sysexAborted++;
                this._sysex = [];
                this._parseState = PARSE_IDLE;
                this._parseByte(byte); // pode ser o início de um pacote válido
            } else {
                this._sysex.push(byte);
            }
            return;
        }

        if (byte >= 0x80) {
            // Byte de status sempre reinicia o pacote: se estávamos no meio de
            // um pacote incompleto, ele estava corrompido mesmo.
            if (this._parseState === PARSE_DATA) {
                this.stats.bytesDiscarded += this._parseData.length;
            }
            this._parseData = [];

            if (byte === START_SYSEX) {
                this._parseState = PARSE_SYSEX;
                this._sysex = [];
                return;
            }
            if (byte === SYSTEM_RESET || byte === END_SYSEX) {
                this._parseState = PARSE_IDLE;
                return;
            }

            const command = byte < 0xf0 ? byte & 0xf0 : byte;
            if (
                command === DIGITAL_MESSAGE ||
                command === ANALOG_MESSAGE ||
                command === REPORT_VERSION
            ) {
                this._parseCommand = byte;
                this._parseExpected = 2;
                this._parseState = PARSE_DATA;
                return;
            }

            // Status desconhecido: descarta só ele e segue sincronizado.
            this.stats.bytesDiscarded++;
            this._parseState = PARSE_IDLE;
            return;
        }

        if (this._parseState !== PARSE_DATA) {
            // Byte de dados sem comando: resto de um pacote perdido.
            this.stats.bytesDiscarded++;
            return;
        }

        this._parseData.push(byte);
        if (this._parseData.length < this._parseExpected) return;

        this._handleMessage(this._parseCommand, this._parseData);
        this._parseData = [];
        this._parseState = PARSE_IDLE;
    }

    _handleMessage (command, data) {
        const value = data[0] | (data[1] << 7);

        if (command === REPORT_VERSION) {
            if (this._onBootSignal) this._onBootSignal();
            return;
        }

        const type = command & 0xf0;
        if (type === DIGITAL_MESSAGE) {
            const port = command & 0x0f;
            this._digitalReported.add(port);
            for (let i = 0; i < 8; i++) {
                const pin = (port * 8) + i;
                const mode = this._pinModes.get(pin);
                // Não deixa o relatório sobrescrever o que nós mesmos escrevemos
                // num pino de saída (o Firmata reporta a porta inteira).
                if (mode === PIN_MODE_OUTPUT || mode === PIN_MODE_PWM || mode === PIN_MODE_SERVO) {
                    continue;
                }
                this.digitalStates[pin] = (value & (1 << i)) ? 1 : 0;
            }
        } else if (type === ANALOG_MESSAGE) {
            this.analogStates[command & 0x0f] = value;
        }
    }

    _handleSysex (payload) {
        if (!payload.length) return;

        if (payload[0] === REPORT_FIRMWARE) {
            if (this._onBootSignal) this._onBootSignal();
            return;
        }

        // Resposta do ultrassônico: [0x62, echoPin, lsb, msb]
        if (payload[0] === PING_SYSEX && payload.length >= 4) {
            const echo = payload[1];
            const durationUs = (payload[2] & 0x7f) | ((payload[3] & 0x7f) << 7);
            const cm = Math.round(durationUs / 58);
            this.ultrasonicStates[echo] = cm;
            this._pendingPings.forEach(pending => {
                if (pending.echo === echo) pending.resolve(cm);
            });
        }
    }
}

export {
    FirmataBoard as default,
    RX_BUFFER_BYTES,
    MAX_BURST_BYTES
};
