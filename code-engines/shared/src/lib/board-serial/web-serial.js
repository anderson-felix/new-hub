/**
 * Transporte serial compartilhado por `piboard-extension` e `esp32-extension`.
 *
 * Responsabilidade única: abrir/fechar a porta via Web Serial API, ler o
 * stream de entrada e escrever bytes. Nenhuma regra de protocolo mora aqui —
 * quem cuida disso é `firmata-board.js` (PiBoard) e `micropython-board.js`
 * (ESP32), cada um na sua extensão. As duas placas falam protocolos e baud
 * rates diferentes, mas abrem e leem a porta exatamente do mesmo jeito — daí
 * este arquivo viver fora das duas, em vez de duplicado.
 *
 * Em ambientes embarcados (WebView) basta que o host injete `navigator.serial`
 * para tudo continuar funcionando sem alteração.
 */

const SerialStatus = {
    DISCONNECTED: 'disconnected',
    CONNECTING: 'connecting',
    CONNECTED: 'connected',
    ERROR: 'error'
};

const isSupported = () => typeof navigator !== 'undefined' && 'serial' in navigator;

/*
 * Um erro de leitura NÃO é uma desconexão.
 *
 * Erros de enquadramento (framing) e estouro de buffer matam o ReadableStream
 * da porta, mas a porta continua aberta — a Web Serial cria um `readable` novo
 * e quem estava lendo só precisa pegar um reader de novo. O ESP8266 provoca
 * isso com frequência: ele fala a 74880 baud enquanto dá boot, e o navegador,
 * lendo a 57600, vê bits quebrados.
 *
 * Tratar esse erro como desconexão era o que fazia a placa aparecer como
 * "conectada!" e o bloco "placa conectada?" responder falso logo em seguida:
 * a leitura morria, o status ia para desconectado e os comandos passavam a ser
 * descartados em silêncio, com a porta ainda aberta e presa no navegador.
 *
 * Então reabrimos o stream. Só desistimos se os erros se repetirem dentro de
 * uma janela curta, que aí não é ruído de boot e sim cabo/placa com problema.
 */
const MAX_READ_ERRORS = 5;
const READ_ERROR_WINDOW_MS = 2000;
const READ_RETRY_DELAY_MS = 50;

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

class WebSerialLink {
    constructor () {
        this.status = SerialStatus.DISCONNECTED;
        this.port = null;
        this.baudRate = 57600;

        this._reader = null;
        this._readLoopPromise = null;
        this._writer = null;
        this._dataCallbacks = [];
        this._statusCallbacks = [];
        this._errorCallbacks = [];

        if (isSupported()) {
            navigator.serial.addEventListener('disconnect', event => {
                if (event.target === this.port) this._handleDisconnect();
            });
        }
    }

    get isConnected () {
        return this.status === SerialStatus.CONNECTED;
    }

    onData (callback) {
        this._dataCallbacks.push(callback);
        return () => {
            this._dataCallbacks = this._dataCallbacks.filter(cb => cb !== callback);
        };
    }

    onStatusChange (callback) {
        this._statusCallbacks.push(callback);
        return () => {
            this._statusCallbacks = this._statusCallbacks.filter(cb => cb !== callback);
        };
    }

    onError (callback) {
        this._errorCallbacks.push(callback);
        return () => {
            this._errorCallbacks = this._errorCallbacks.filter(cb => cb !== callback);
        };
    }

    _setStatus (status) {
        if (this.status === status) return;
        this.status = status;
        this._statusCallbacks.forEach(cb => cb(status));
    }

    _emitError (error) {
        this._errorCallbacks.forEach(cb => cb(error));
    }

    /**
     * Pede uma porta ao usuário (precisa ser chamado dentro de um gesto do
     * usuário — clique em botão) e abre a conexão.
     * @param {object} options - `{baudRate}`.
     * @returns {Promise<void>} resolve quando a porta está aberta e lendo.
     */
    async requestAndConnect (options = {}) {
        if (!isSupported()) {
            throw new Error('WEB_SERIAL_UNSUPPORTED');
        }
        const port = await navigator.serial.requestPort();
        return this.connect(port, options);
    }

    async connect (port, options = {}) {
        if (this.isConnected) await this.disconnect();

        this.port = port;
        this.baudRate = options.baudRate || this.baudRate;
        this._setStatus(SerialStatus.CONNECTING);

        try {
            await this.port.open({
                baudRate: this.baudRate,
                dataBits: 8,
                stopBits: 1,
                parity: 'none',
                // O Firmata não usa handshake; o controle de fluxo real é feito
                // pelo escalonador de escrita do firmata-board.
                flowControl: 'none'
            });
            this._writer = this.port.writable.getWriter();
            this._setStatus(SerialStatus.CONNECTED);
            this._readLoopPromise = this._readLoop();
        } catch (error) {
            this._setStatus(SerialStatus.ERROR);
            this._emitError(error);
            throw error;
        }
    }

    async _readLoop () {
        let errorCount = 0;
        let windowStart = 0;

        while (this.port && this.isConnected) {
            // `readable` nulo é perda definitiva (cabo arrancado); depois de um
            // erro comum o navegador já deixou um stream novo no lugar.
            if (!this.port.readable) {
                this._handleDisconnect();
                return;
            }

            this._reader = this.port.readable.getReader();
            try {
                for (;;) {
                    const {value, done} = await this._reader.read();
                    if (done) break;
                    if (value && value.length) {
                        this._dataCallbacks.forEach(cb => cb(value));
                    }
                }
            } catch (error) {
                // `NetworkError` é o navegador dizendo que perdeu o dispositivo:
                // reabrir o stream não traz de volta. No Linux isto costuma ser
                // o ModemManager sondando a porta com comandos AT logo depois
                // que ela abre — a placa continua no sistema, mas a sessão do
                // navegador já era.
                if (error && error.name === 'NetworkError') {
                    // eslint-disable-next-line no-console
                    console.warn('[PiBoard] o navegador perdeu a porta serial:', error);
                    this._emitError(error);
                    this._handleDisconnect();
                    return;
                }

                const now = Date.now();
                if (now - windowStart > READ_ERROR_WINDOW_MS) {
                    windowStart = now;
                    errorCount = 0;
                }
                errorCount++;
                // eslint-disable-next-line no-console
                console.warn(
                    `[PiBoard] erro de leitura na serial (${errorCount}), reabrindo o stream:`,
                    error
                );
                this._emitError(error);
                if (errorCount >= MAX_READ_ERRORS) {
                    this._handleDisconnect();
                    return;
                }
                await delay(READ_RETRY_DELAY_MS);
            } finally {
                try {
                    this._reader.releaseLock();
                } catch (e) {
                    // stream já liberado
                }
                this._reader = null;
            }
        }
    }

    /**
     * Ajusta os sinais de controle DTR/RTS da porta.
     *
     * NINGUÉM chama isto para uma conexão MicroPython comum — o
     * `micropython-board.js` explica por quê no `handshake()`: o circuito de
     * auto-reset do ESP32 (EN/GPIO0 amarrados a DTR/RTS) reage à TRANSIÇÃO do
     * sinal, então forçar um valor "seguro" é, ele mesmo, o pulso que reseta a
     * placa ou a joga no bootloader de gravação da ROM. Existe como utilitário
     * reservado para um recurso futuro que precise pedir um reset de
     * propósito (por exemplo, um botão de "gravar firmware"), não para uso
     * casual no caminho de conexão.
     *
     * Silencioso de propósito: nem toda plataforma expõe os sinais, e não ter
     * controle deles não é motivo para a conexão falhar.
     *
     * @param {object} signals - `{dataTerminalReady, requestToSend}`.
     * @returns {Promise<void>} resolve mesmo quando o driver não suporta.
     */
    async setSignals (signals) {
        if (!this.port || typeof this.port.setSignals !== 'function') return;
        try {
            await this.port.setSignals(signals);
        } catch (error) {
            // eslint-disable-next-line no-console
            console.warn('[PiBoard] não foi possível ajustar DTR/RTS:', error);
        }
    }

    /**
     * Escreve bytes na porta. Não faz nenhum controle de ritmo: use sempre a
     * fila do firmata-board, que é quem garante que a placa consegue acompanhar.
     * @param {Uint8Array} bytes - bytes a enviar.
     * @returns {Promise<void>} resolve quando o driver aceitou os bytes.
     */
    async write (bytes) {
        if (!this._writer) throw new Error('SERIAL_NOT_CONNECTED');
        await this._writer.write(bytes);
    }

    async disconnect () {
        this._setStatus(SerialStatus.DISCONNECTED);
        const port = this.port;

        if (this._reader) {
            try {
                await this._reader.cancel();
            } catch (e) {
                // ignora: já cancelado
            }
        }
        if (this._readLoopPromise) {
            try {
                await this._readLoopPromise;
            } catch (e) {
                // ignora: erro tratado no loop
            }
            this._readLoopPromise = null;
        }
        if (this._writer) {
            try {
                await this._writer.close();
            } catch (e) {
                try {
                    this._writer.releaseLock();
                } catch (e2) {
                    // ignora
                }
            }
            this._writer = null;
        }
        if (port) {
            const deadline = Date.now() + 1500;
            while (((port.readable && port.readable.locked) || (port.writable && port.writable.locked)) &&
                Date.now() < deadline) {
                await delay(25);
            }
            try {
                await port.close();
            } catch (e) {
                // ignora: porta já fechada pelo sistema
            }
            this.port = null;
            await delay(100);
        }
    }

    _handleDisconnect () {
        const port = this.port;
        const writer = this._writer;
        this._writer = null;
        this.port = null;
        this._setStatus(SerialStatus.DISCONNECTED);

        // Fechar é obrigatório: sem isto a porta fica aberta e presa no
        // navegador, e a próxima tentativa de conectar esbarra em "porta em
        // uso" até a aba ser fechada.
        if (writer) {
            try {
                writer.releaseLock();
            } catch (e) {
                // já liberado
            }
        }
        if (port) {
            port.close().catch(() => {
                // a porta pode já ter sumido com o cabo; nada a fazer
            });
        }
    }
}

export {WebSerialLink as default, SerialStatus, isSupported};
