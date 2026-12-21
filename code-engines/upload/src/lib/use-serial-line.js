/**
 * Ler a serial da placa "de carona", sem tomar a porta de ninguém.
 *
 * Os monitores (ver components/board-monitors/) escutam o que a placa está
 * imprimindo — `Serial.println(valor)` no Arduino, `print(valor)` no
 * MicroPython — enquanto a conexão do editor continua a mesma. É o equivalente
 * ao `useSerialLine` do hub-web, mas aqui não existe a dança de baud rate que
 * lá era necessária pra não brigar com o Firmata: no Upload Mode a porta já é
 * aberta no baud da placa escolhida (ver lib/board-connection.js), e quem
 * quiser outro pede explicitamente (Monitor Serial).
 *
 * POR QUE TUDO PASSA POR UM "FLUSH" DE TEMPO EM TEMPO
 *
 * A placa manda dados MUITO mais rápido do que uma tela precisa (ou consegue)
 * ser redesenhada: um `while True: print(x)` a 115200 baud entrega pedaços
 * dezenas ou centenas de vezes por segundo. Um setState por pedaço significa
 * um render do React por pedaço - e, no Monitor Serial, também concatenar e
 * recortar um texto de milhares de caracteres a cada um deles. É isso que
 * travava a página.
 *
 * Então os dados que chegam vão pra uma ref (custo zero, sem render) e a tela
 * é atualizada num ritmo fixo, com tudo que se acumulou desde a última vez.
 * Nenhum dado é perdido: o que muda é só a frequência com que a tela mostra.
 */
import {useCallback, useEffect, useRef, useState} from 'react';
import {getBoardLink, isBoardConnected, onBoardConnectionChange} from './board-connection';

// 12 atualizações por segundo: o olho não distingue mais que isso num
// terminal rolando, e é folgado pra qualquer quantidade de dados.
const FLUSH_INTERVAL_MS = 80;

// Um decodificador POR SESSÃO de escuta, e sempre em modo `stream`.
//
// A serial não respeita fronteira de caractere: um "ç" (2 bytes em UTF-8) pode
// chegar partido entre dois pedaços. Decodificando pedaço a pedaço sem estado,
// cada metade vira "�" - e o caractere seguinte, que estava inteiro, às vezes
// se perde junto. Em modo stream o decodificador guarda o byte pendente e
// junta com o próximo pedaço.
//
// Isso NÃO conserta lixo de verdade: byte que não é UTF-8 (protocolo binário,
// Firmata, ou baud errado) continua aparecendo como "�", porque é o que ele é.
const createDecoder = () => new TextDecoder('utf-8');

/**
 * `true` enquanto a placa estiver conectada, acompanhando conexão e queda
 * (cabo arrancado) sem precisar do Redux.
 * @returns {boolean} estado atual da conexão.
 */
export const useBoardConnection = function () {
    const [connected, setConnected] = useState(isBoardConnected());
    useEffect(() => onBoardConnectionChange(setConnected), []);
    return connected;
};

/**
 * Entrega cada pedaço de texto que chega da placa, na hora em que chega.
 *
 * CUIDADO: isto roda no ritmo da placa, não no da tela. `onText` NÃO pode
 * chamar setState direto - guarde numa ref e mostre de tempos em tempos (é o
 * que useSerialBuffer e useSerialLine fazem).
 * @param {boolean} isListening - liga/desliga a escuta.
 * @param {function} onText - recebe cada pedaço já decodificado.
 * @returns {void}
 */
const useSerialChunks = function (isListening, onText) {
    // O callback vive numa ref pra escuta não ser cancelada e reaberta a cada
    // render só porque a função mudou de identidade.
    const onTextRef = useRef(onText);
    onTextRef.current = onText;

    useEffect(() => {
        if (!isListening) return;
        const link = getBoardLink();
        if (!link) return;
        const decoder = createDecoder();
        return link.onData(bytes => onTextRef.current(decoder.decode(bytes, {stream: true})));
    }, [isListening]);
};

/**
 * Roda `flush` a cada FLUSH_INTERVAL_MS enquanto estiver escutando.
 * @param {boolean} isListening - liga/desliga o ciclo.
 * @param {function} flush - o que fazer a cada volta.
 * @returns {void}
 */
const useFlushInterval = function (isListening, flush) {
    const flushRef = useRef(flush);
    flushRef.current = flush;

    // Declarado ANTES do efeito do intervalo de propósito: o React desmonta os
    // efeitos na ordem em que foram criados, então quando a limpeza do
    // intervalo rodar, este aqui já marcou que o componente saiu - e a última
    // volta não tenta mais mexer no state de um componente desmontado.
    const isMountedRef = useRef(true);
    useEffect(() => () => {
        isMountedRef.current = false;
    }, []);

    useEffect(() => {
        if (!isListening) return;
        const intervalId = setInterval(() => flushRef.current(), FLUSH_INTERVAL_MS);
        return () => {
            clearInterval(intervalId);
            // Última volta ao parar: o que chegou nos últimos milissegundos
            // também tem que aparecer.
            if (isMountedRef.current) flushRef.current();
        };
    }, [isListening]);
};

/**
 * Todo o texto recebido, cortado no tamanho máximo (terminal do Monitor
 * Serial).
 * @param {boolean} isListening - liga/desliga a escuta.
 * @param {number} maxChars - quantos caracteres manter (os mais antigos saem).
 * @returns {{text: string, append: function, clear: function}} texto atual,
 *   uma função pra escrever no terminal localmente (o eco do que foi enviado)
 *   e uma pra limpar.
 */
export const useSerialBuffer = function (isListening, maxChars) {
    const [text, setText] = useState('');
    // pending = o que chegou e ainda não foi pra tela; full = o texto todo,
    // que é o que vai pro state a cada flush.
    const pendingRef = useRef('');
    const fullRef = useRef('');

    useSerialChunks(isListening, useCallback(chunk => {
        pendingRef.current += chunk;
    }, []));

    useFlushInterval(isListening, useCallback(() => {
        if (!pendingRef.current) return;
        fullRef.current = (fullRef.current + pendingRef.current).slice(-maxChars);
        pendingRef.current = '';
        setText(fullRef.current);
    }, [maxChars]));

    const append = useCallback(extra => {
        fullRef.current = (fullRef.current + extra).slice(-maxChars);
        setText(fullRef.current);
    }, [maxChars]);

    const clear = useCallback(() => {
        pendingRef.current = '';
        fullRef.current = '';
        setText('');
    }, []);

    return {text, append, clear};
};

/**
 * Junta os pedaços e entrega a ÚLTIMA LINHA COMPLETA que a placa imprimiu —
 * é o formato que os monitores de sensor esperam (um valor por linha). Linhas
 * intermediárias que chegaram entre duas atualizações de tela são descartadas
 * de propósito: num medidor só interessa o valor mais recente.
 * @param {boolean} isListening - liga/desliga a escuta.
 * @returns {string} última linha recebida ('' antes da primeira).
 */
export const useSerialLine = function (isListening) {
    const [lastLine, setLastLine] = useState('');
    const bufferRef = useRef('');
    const lastLineRef = useRef('');

    useSerialChunks(isListening, useCallback(chunk => {
        bufferRef.current += chunk;
        if (!bufferRef.current.includes('\n')) {
            // Placa muda que só manda lixo sem quebra de linha não pode fazer
            // o buffer crescer pra sempre.
            if (bufferRef.current.length > 4096) bufferRef.current = bufferRef.current.slice(-64);
            return;
        }
        const lines = bufferRef.current.split('\n');
        // O último pedaço pode estar pela metade (a placa ainda não terminou
        // de mandar a linha) - volta pro buffer e espera o resto.
        bufferRef.current = lines.pop() || '';
        for (let i = lines.length - 1; i >= 0; i--) {
            const line = lines[i].trim();
            if (line) {
                lastLineRef.current = line;
                return;
            }
        }
    }, []));

    useFlushInterval(isListening, useCallback(() => {
        setLastLine(previous => (previous === lastLineRef.current ? previous : lastLineRef.current));
    }, []));

    // Sessão nova começa limpa: o valor de antes é de outra medição.
    useEffect(() => {
        if (!isListening) bufferRef.current = '';
    }, [isListening]);

    return lastLine;
};

/**
 * Converte a última linha num número, preso a uma faixa.
 * @param {string} line - linha crua vinda da placa.
 * @param {number} min - menor valor aceito.
 * @param {number} max - maior valor aceito.
 * @returns {number} número lido, ou `min` quando a linha não é um número.
 */
export const parseSerialNumber = function (line, min, max) {
    const parsed = parseInt(line, 10);
    if (isNaN(parsed)) return min;
    return Math.max(min, Math.min(max, parsed));
};
