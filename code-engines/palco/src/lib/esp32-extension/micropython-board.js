/**
 * Camada MicroPython da extensão ESP32 — modo raw REPL puro.
 *
 * Expõe a mesma interface do `firmata-board.js` (da extensão PiBoard) —
 * `handshake`, `setDigital`,
 * `setPwm`, `setServo`, `getDigital`, `getAnalog`, `getUltrasonic`, `allOff` —
 * para que os blocos em `index.js` não precisem saber com que placa estão
 * falando. O que muda é o que corre por baixo: aqui não existe nenhum arquivo
 * gravado na placa. Cada bloco manda um trecho de Python direto pro REPL da
 * placa, exatamente como digitar num terminal (`miniterm`, Thonny) — só que
 * automatizado.
 *
 * ── Por que não um agente? ──────────────────────────────────────────────
 *
 * A versão anterior gravava um `picode_agent.py` na placa que ficava rodando
 * em segundo plano, falando um protocolo de linha compacto. Isso é mais
 * rápido (um bloco vira 3-4 bytes, sem compilar nada na placa a cada
 * comando) e permite sensores relatando sozinhos em segundo plano — mas o
 * upload do agente se mostrou frágil na prática: um arquivo que fica pela
 * metade numa queda de conexão sobrevive a uma checagem de versão que só olha
 * o número, e o `import` do agente corrompido falha com `SyntaxError` sem
 * dar nenhuma pista de fora. Manter a placa sempre com um arquivo próprio
 * dela era uma fonte de bugs desproporcional ao ganho.
 *
 * Sem agente, cada comando é uma transação raw-REPL completa e autocontida:
 * não há nada gravado que possa ficar pela metade, e o pior caso de falha é
 * comando isolado que não teve efeito — nunca um estado inconsistente
 * persistente na placa. O custo é velocidade: um bloco dentro de "sempre"
 * agora paga o tempo de compilar+executar+responder a cada execução, em vez
 * de mandar 3 bytes por uma fila já ritmada. Documentado em detalhe na
 * conversa que motivou esta escolha — é uma troca deliberada, não um
 * descuido.
 *
 * ── Estado entre comandos ────────────────────────────────────────────────
 *
 * O raw REPL do MicroPython mantém o MESMO namespace global entre execuções
 * separadas (cada Ctrl-D roda no mesmo interpretador, não um processo novo) —
 * isso é o que uma sessão interativa normal também faz, e é o que permite
 * guardar os objetos de PWM/servo como variáveis globais (`_p9`, `_s9`) que
 * sobrevivem de um comando para o outro. Sem isso, recriar `PWM(Pin(9),
 * freq=1000)` a cada bloco reinicializaria o periférico e piscaria o LED ou
 * engasgaria o servo a cada execução. Pino digital simples (entrada ou
 * saída) não precisa dessa persistência — criar um `Pin` de novo é
 * instantâneo e não tem efeito colateral visível.
 */

import {SerialStatus} from '../board-serial/web-serial';
import uiText from '../ui-text';

// ── Bytes de controle do REPL ───────────────────────────────────────────────
const CTRL_A = '\x01'; // entra no raw REPL
const CTRL_C = '\x03'; // interrompe o programa em execução
const CTRL_D = '\x04'; // executa o que foi digitado / fim de resposta

const RAW_REPL_BANNER = 'raw REPL; CTRL-B to exit';

/** Nome do agente de uma versão anterior — só usado para limpar a placa. */
const LEGACY_AGENT_FILENAME = 'picode_agent.py';

// ── Tempos ──────────────────────────────────────────────────────────────────
const RAW_REPL_TIMEOUT_MS = 2500;
const RAW_REPL_ATTEMPTS = 4;
const EXEC_TIMEOUT_MS = 4000;

const WARNING_THROTTLE_MS = 5000;

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const encoder = new TextEncoder();

/**
 * Última linha não vazia de um bloco de texto.
 *
 * Um traceback do MicroPython tem várias linhas; a última (`NomeDoErro:
 * mensagem`) é a única que interessa num aviso curto de toast.
 *
 * @param {string} text - texto de erro cru, possivelmente multilinha.
 * @returns {string} a linha mais informativa.
 */
const lastLine = text => {
    const lines = text.split('\n')
        .map(line => line.trim())
        .filter(Boolean);
    return lines.length ? lines[lines.length - 1] : text.trim();
};

class MicroPythonBoard {
    /**
     * @param {object} link - transporte serial (`WebSerialLink`).
     */
    constructor (link) {
        this.link = link;

        // Espelho local só para os blocos que precisam de valor síncrono
        // durante a MESMA volta do sequenciador — hoje nenhum usa isto,
        // mantido por paridade de forma com o `firmata-board.js`.
        this.digitalStates = {};
        this.analogStates = {};
        this.ultrasonicStates = {};

        this.ready = false;

        // ── Parser do REPL ──────────────────────────────────────────────────
        this._replBuffer = '';
        this._replWaiter = null;

        // ── Fila: só uma transação raw-REPL de cada vez ────────────────────
        this._chain = Promise.resolve();

        // Pinos que já viraram PWM/servo (variável global criada na placa) —
        // é o que `allOff` usa para saber o que precisa zerar.
        this._pwmPins = new Set();
        this._servoPins = new Set();
        // Pinos que já foram escritos como saída digital simples — também
        // zerados no `allOff`.
        this._digitalOutPins = new Set();

        // Dedupe: comando idêntico ao último enviado para o mesmo destino não
        // vale a pena mandar de novo. Cada transação aqui custa uma rodada
        // completa de compilar+executar+responder, bem mais cara que o envio
        // de 3 bytes do protocolo antigo — sem isto, um "sempre → ligar pino"
        // enche a fila com o mesmo comando repetido inutilmente.
        this._lastSent = new Map();

        this._lastWarningAt = 0;
        this._onWarning = null;

        this.stats = {
            commandsSent: 0,
            commandsDeduped: 0,
            commandsFailed: 0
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
     * Registra um callback para avisos (comando que falhou, etc.).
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
        console.warn(`[PiBoard/MicroPython] ${message}`, this.stats);
        if (this._onWarning) this._onWarning(message, this.stats);
    }

    // ── Ciclo de vida ───────────────────────────────────────────────────────

    /**
     * Entra no raw REPL e deixa a placa pronta para receber comandos.
     *
     * Não grava nada na placa — não há upload, não há checagem de versão. Só
     * importa, uma vez, o que os comandos por bloco vão usar (o raw REPL
     * mantém o namespace global entre execuções, então isto fica disponível
     * para todo comando seguinte sem precisar reimportar), e limpa um agente
     * de uma versão anterior, se sobrou algum.
     *
     * @returns {Promise<void>} resolve quando a placa está pronta.
     */
    async handshake () {
        this._resetLocalState();
        await this._enterRawRepl();

        // Uma vez só por conexão: todo comando por bloco depende de `Pin` e
        // `PWM`/`ADC`/`time` já estarem no namespace global do REPL — sem
        // isto, o primeiro bloco quebraria com `NameError`.
        const prelude = await this._exec('from machine import Pin, PWM, ADC\r\nimport time');
        if (prelude.err.trim()) throw new Error(`MICROPYTHON_PRELUDE_FAILED: ${lastLine(prelude.err)}`);

        // Melhor esforço: uma versão anterior desta extensão gravava um
        // agente na placa. Se sobrou um (possivelmente corrompido, é o que
        // motivou abandonar essa abordagem), ele nunca mais é importado — mas
        // não custa nada tirá-lo do caminho.
        await this._exec(
            `try:\r\n    import os\r\n    os.remove('${LEGACY_AGENT_FILENAME}')\r\nexcept Exception:\r\n    pass`
        );

        this.ready = true;
    }

    _resetLocalState () {
        this.digitalStates = {};
        this.analogStates = {};
        this.ultrasonicStates = {};
        this._pwmPins.clear();
        this._servoPins.clear();
        this._digitalOutPins.clear();
        this._lastSent.clear();
        this._replBuffer = '';
        this._chain = Promise.resolve();
    }

    _handleDisconnected () {
        this.ready = false;

        if (this._replWaiter) {
            const waiter = this._replWaiter;
            this._replWaiter = null;
            clearTimeout(waiter.timer);
            waiter.reject(new Error('MICROPYTHON_DISCONNECTED'));
        }

        // Nada fica "em voo" de verdade (cada transação já espera a resposta
        // antes de resolver), então só é preciso garantir que a próxima
        // chamada não herde uma corrente presa numa rejeição.
        this._chain = Promise.resolve();
    }

    /**
     * Zera tudo que os blocos desta conexão podem ter deixado ligado.
     * @returns {Promise<void>} resolve quando o comando foi enviado.
     */
    async allOff () {
        if (!this.isConnected || !this.ready) return;

        const statements = [];
        this._pwmPins.forEach(pin => statements.push(`_p${pin}.duty_u16(0)`));
        this._servoPins.forEach(pin => statements.push(`_s${pin}.duty_u16(0)`));
        this._digitalOutPins.forEach(pin => statements.push(`Pin(${pin},Pin.OUT).value(0)`));

        // O espelho precisa acompanhar: `getDigital` responde por ele nos pinos
        // que acionamos, então sem isto "pino digital 4 ligado?" continuaria
        // dizendo que sim com o pino já apagado pelo "parar tudo".
        this._pwmPins.forEach(pin => {
            this.digitalStates[pin] = 0;
        });
        this._servoPins.forEach(pin => {
            this.digitalStates[pin] = 0;
        });
        this._digitalOutPins.forEach(pin => {
            this.digitalStates[pin] = 0;
        });

        if (!statements.length) return;

        // Cada linha no seu próprio try/except: uma falha isolada (pino que
        // não existe mais, variável que nunca chegou a ser criada) não pode
        // impedir as outras de rodar.
        const code = statements
            .map(statement => `try:\r\n    ${statement}\r\nexcept Exception:\r\n    pass`)
            .join('\r\n');
        await this._run(code);

        this._lastSent.clear();
    }

    dispose () {
        if (this._unsubscribeData) this._unsubscribeData();
        if (this._unsubscribeStatus) this._unsubscribeStatus();
    }

    // ── REPL: entrada e transação ────────────────────────────────────────────

    _writeText (text) {
        return this.link.write(encoder.encode(text));
    }

    /**
     * Espera o buffer do REPL casar com um teste.
     * @param {Function} predicate - recebe o buffer, devolve verdadeiro quando basta.
     * @param {number} timeout - tempo máximo em ms.
     * @returns {Promise<string>} o buffer no momento em que o teste passou.
     */
    _waitForRepl (predicate, timeout) {
        return new Promise((resolve, reject) => {
            const waiter = {predicate, resolve, reject, timer: null};
            waiter.timer = setTimeout(() => {
                if (this._replWaiter === waiter) this._replWaiter = null;
                reject(new Error('MICROPYTHON_TIMEOUT'));
            }, timeout);
            this._replWaiter = waiter;
            // O que já chegou pode bastar: a resposta costuma vir inteira num
            // `read` só, antes de alguém pedir por ela.
            this._checkReplWaiter();
        });
    }

    _checkReplWaiter () {
        const waiter = this._replWaiter;
        if (!waiter) return;
        if (!waiter.predicate(this._replBuffer)) return;
        this._replWaiter = null;
        clearTimeout(waiter.timer);
        waiter.resolve(this._replBuffer);
    }

    _onData (bytes) {
        let text = '';
        for (let i = 0; i < bytes.length; i++) {
            text += String.fromCharCode(bytes[i]);
        }
        this._replBuffer += text;
        this._checkReplWaiter();
    }

    async _enterRawRepl () {
        // Mais de uma tentativa porque a primeira pode cair no vazio: a placa
        // reinicia ao abrir a porta e engole o que chegar durante o boot, e um
        // script de uma sessão anterior ainda pode estar segurando o stdin até
        // o Ctrl-C fazer efeito.
        for (let attempt = 0; attempt < RAW_REPL_ATTEMPTS; attempt++) {
            try {
                this._replBuffer = '';
                await this._writeText(`\r${CTRL_C}${CTRL_C}`);
                await delay(250);
                await this._writeText('\x02');
                await delay(80);
                this._replBuffer = '';
                await this._writeText(`\r${CTRL_A}`);
                await this._waitForRepl(
                    buffer => buffer.includes(RAW_REPL_BANNER),
                    RAW_REPL_TIMEOUT_MS
                );
                return;
            } catch (error) {
                if (attempt === RAW_REPL_ATTEMPTS - 1) throw new Error('MICROPYTHON_NO_REPL');
                await delay(200);
            }
        }
    }

    /**
     * Executa um trecho de Python no raw REPL.
     * @param {string} code - código a executar.
     * @param {number} [timeout] - tempo máximo em ms.
     * @returns {Promise<{out: string, err: string}>} saída e erro do trecho.
     */
    async _exec (code, timeout = EXEC_TIMEOUT_MS) {
        this._replBuffer = '';
        await this._writeText(code + CTRL_D);

        // A placa responde `OK<stdout>\x04<stderr>\x04>`.
        const buffer = await this._waitForRepl(text => {
            const ok = text.indexOf('OK');
            if (ok === -1) return false;
            const rest = text.slice(ok + 2);
            const first = rest.indexOf(CTRL_D);
            if (first === -1) return false;
            return rest.indexOf(CTRL_D, first + 1) !== -1;
        }, timeout);

        const rest = buffer.slice(buffer.indexOf('OK') + 2);
        const first = rest.indexOf(CTRL_D);
        const second = rest.indexOf(CTRL_D, first + 1);
        return {
            out: rest.slice(0, first),
            err: rest.slice(first + 1, second)
        };
    }

    /**
     * Enfileira uma transação raw-REPL, garantindo só uma em voo por vez — o
     * raw REPL não aceita um segundo comando antes da resposta do anterior.
     * @param {string} code - código a executar.
     * @returns {Promise<{out: string, err: string}>} saída e erro do trecho.
     */
    _run (code) {
        const next = this._chain
            .then(() => {
                if (!this.isConnected || !this.ready) return {out: '', err: ''};
                return this._exec(code);
            })
            .catch(error => ({out: '', err: (error && error.message) || String(error)}));
        this._chain = next;
        return next;
    }

    /**
     * Roda um comando só se ele for diferente do último enviado para a mesma
     * chave — ver o comentário sobre dedupe no construtor.
     * @param {string} key - identifica o destino (ex.: `d:2`, `p:9`).
     * @param {string} code - código a executar se não for repetição.
     * @returns {Promise<{out: string, err: string}>} saída e erro do trecho.
     */
    async _runDeduped (key, code) {
        if (this._lastSent.get(key) === code) {
            this.stats.commandsDeduped++;
            return {out: '', err: ''};
        }
        this._lastSent.set(key, code);
        this.stats.commandsSent++;
        const {out, err} = await this._run(code);
        if (err.trim()) {
            this._lastSent.delete(key);
            this.stats.commandsFailed++;
            this._warn(uiText('comando recusado pela placa: {0}', lastLine(err)));
        }
        return {out, err};
    }

    // ── API pública de I/O ──────────────────────────────────────────────────

    /**
     * Escreve nível alto/baixo num pino digital.
     * @param {number|string} pin - número do GPIO.
     * @param {boolean|number} value - estado desejado.
     * @returns {Promise<void>} resolve quando a placa confirmou o comando.
     */
    async setDigital (pin, value) {
        const gpio = parseInt(pin, 10);
        if (isNaN(gpio)) return;
        const level = value === true || value === 1 ? 1 : 0;
        this._digitalOutPins.add(gpio);
        this.digitalStates[gpio] = level;
        await this._runDeduped(`d:${gpio}`, `Pin(${gpio},Pin.OUT).value(${level})`);
    }

    /**
     * Escreve um valor PWM (0-255) num pino.
     * @param {number|string} pin - número do GPIO.
     * @param {number} value - valor PWM.
     * @returns {Promise<void>} resolve quando a placa confirmou o comando.
     */
    async setPwm (pin, value) {
        const gpio = parseInt(pin, 10);
        if (isNaN(gpio)) return;
        const level = Math.max(0, Math.min(255, Math.round(value) || 0));
        const varName = `_p${gpio}`;
        this._pwmPins.add(gpio);
        this.digitalStates[gpio] = level > 0 ? 1 : 0;
        const code = `if '${varName}' not in globals(): ${varName}=PWM(Pin(${gpio}),freq=1000)\r\n` +
            `${varName}.duty_u16(${level * 257})`;
        await this._runDeduped(`p:${gpio}`, code);
    }

    /**
     * Move um servo para o ângulo indicado.
     * @param {number|string} pin - número do GPIO.
     * @param {number} degree - ângulo de 0 a 180.
     * @returns {Promise<void>} resolve quando a placa confirmou o comando.
     */
    async setServo (pin, degree) {
        const gpio = parseInt(pin, 10);
        if (isNaN(gpio)) return;
        const angle = Math.max(0, Math.min(180, Math.round(degree) || 0));
        const varName = `_s${gpio}`;
        this._servoPins.add(gpio);
        // 500-2500 µs é a faixa de pulso que a maioria dos servos de hobby
        // aceita; duty_u16 é fração de 65535 sobre um período de 20 ms (50 Hz).
        const us = 500 + Math.round((2000 * angle) / 180);
        const duty = Math.round((us * 65535) / 20000);
        const code = `if '${varName}' not in globals(): ${varName}=PWM(Pin(${gpio}),freq=50)\r\n` +
            `${varName}.duty_u16(${duty})`;
        await this._runDeduped(`s:${gpio}`, code);
    }

    /**
     * Coloca o pino em entrada com pull-up. Sem efeito aqui: esta extensão não
     * tem nenhum bloco de botão embutido (isso é específico da placa PiBoard),
     * mantido só para a interface bater com `firmata-board.js`.
     * @returns {Promise<void>} resolve imediatamente.
     */
    setPullup () {
        return Promise.resolve();
    }

    /**
     * Se algum bloco desta conexão está acionando o pino.
     * @param {number} gpio - número do GPIO.
     * @returns {boolean} verdadeiro se o pino é saída nossa.
     */
    _isDriven (gpio) {
        return this._digitalOutPins.has(gpio) ||
            this._pwmPins.has(gpio) ||
            this._servoPins.has(gpio);
    }

    /**
     * Lê o estado atual de um pino digital.
     *
     * Um pino que NÓS estamos acionando não é lido da placa: devolvemos o
     * estado espelhado, que é o mesmo contrato do `firmata-board.js` (lá o
     * relatório da placa nunca sobrescreve um pino de saída).
     *
     * O motivo não é só economia de viagem. Em MicroPython, passar o modo no
     * construtor — `Pin(4, Pin.IN)` — RECONFIGURA o pino na hora, e um pino
     * que estava em Pin.OUT vira entrada e larga o nível que estava mantendo.
     * Perguntar "pino digital 4 ligado?" logo depois de ligar o pino 4 apagava
     * o pino, e o `ligar pino 4` seguinte nem consertava: como o código gerado
     * era idêntico ao último, o `_runDeduped` engolia o comando e o pino ficava
     * apagado para sempre. Sem o argumento de modo, `Pin(4)` só devolve um
     * objeto para o pino, sem tocar na configuração.
     *
     * @param {number|string} pin - número do GPIO.
     * @returns {Promise<boolean>} verdadeiro se o pino está em nível alto.
     */
    async getDigital (pin) {
        const gpio = parseInt(pin, 10);
        if (isNaN(gpio)) return false;

        if (this._isDriven(gpio)) return this.digitalStates[gpio] === 1;

        const {out} = await this._run(`print(Pin(${gpio},Pin.IN).value())`);
        const level = out.trim() === '1' ? 1 : 0;
        this.digitalStates[gpio] = level;
        return level === 1;
    }

    /**
     * Lê um canal analógico.
     * @param {number|string} pin - número do GPIO com ADC.
     * @returns {Promise<number>} valor lido, normalizado para 0-1023.
     */
    async getAnalog (pin) {
        const gpio = typeof pin === 'string' && pin.toUpperCase().startsWith('A') ?
            parseInt(pin.substring(1), 10) :
            parseInt(pin, 10);
        if (isNaN(gpio)) return 0;

        // O ADC de 12 bits é normalizado para 0-1023 (>>2) para o bloco "pino
        // analógico" valer o mesmo nas duas placas. A forma de pedir os 3,3V
        // de fundo de escala mudou de versão do MicroPython — o `atten=` no
        // construtor é o jeito novo, o `.atten()` depois é o de compatibilidade.
        const code = `try:\r\n    print(ADC(Pin(${gpio}),atten=ADC.ATTN_11DB).read()>>2)\r\n` +
            `except TypeError:\r\n    _a=ADC(Pin(${gpio}));_a.atten(ADC.ATTN_11DB);print(_a.read()>>2)`;
        const {out} = await this._run(code);
        const value = parseInt(out.trim(), 10);
        const reading = isNaN(value) ? 0 : value;
        this.analogStates[gpio] = reading;
        return reading;
    }

    /**
     * Mede distância com um HC-SR04.
     * @param {number|string} trigPin - pino de trigger.
     * @param {number|string} echoPin - pino de eco.
     * @returns {Promise<number>} distância em centímetros.
     */
    async getUltrasonic (trigPin, echoPin) {
        const trig = parseInt(trigPin, 10);
        const echo = parseInt(echoPin, 10);
        if (isNaN(trig) || isNaN(echo)) return 0;

        this._digitalOutPins.delete(trig);
        const code = [
            `_t=Pin(${trig},Pin.OUT);_e=Pin(${echo},Pin.IN)`,
            '_t.value(0);time.sleep_us(5);_t.value(1);time.sleep_us(10);_t.value(0)',
            'try:',
            '    from machine import time_pulse_us as _tpu',
            '    _us=_tpu(_e,1,30000)',
            '    print((_us*10//58) if _us>=0 else 0)',
            'except ImportError:',
            '    print(0)'
        ].join('\r\n');

        const {out} = await this._run(code);
        const tenths = parseInt(out.trim(), 10);
        const cm = isNaN(tenths) ? 0 : tenths / 10;
        this.ultrasonicStates[echo] = cm;
        return cm;
    }
}

export default MicroPythonBoard;
