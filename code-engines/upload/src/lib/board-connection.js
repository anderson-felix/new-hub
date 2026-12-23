/**
 * Porta serial escolhida para a placa selecionada no Upload Mode.
 *
 * Isto é só "escolher a porta": abre a Web Serial API e mantém a conexão viva
 * num singleton simples, para que uma futura API de compilação+upload possa
 * pegar essa mesma porta e escrever o sketch/script gerado nela. Não carrega
 * nenhuma extensão (piboard/esp32) nem seus blocos — aquelas são para
 * controle remoto ao vivo, um recurso à parte do Upload Mode.
 */
import WebSerialLink, {isSupported as isWebSerialSupported} from './board-serial/web-serial';
import {getBoardBaudRate} from './boards';
import uiText from './ui-text';

let link = null;

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// Quem quiser acompanhar o estado da conexão (o botão "Conectar"/"Desconectar",
// por exemplo) se inscreve aqui: o cabo pode ser arrancado a qualquer momento,
// e aí ninguém chamou disconnectBoard() mas a placa já era.
let connectionListeners = [];

const notifyConnectionChange = () => {
    const connected = Boolean(link && link.isConnected);
    connectionListeners.forEach(cb => cb(connected));
};

/**
 * Avisa sempre que a placa conectar ou desconectar (inclusive por cabo
 * arrancado).
 * @param {function} callback - recebe `true`/`false`.
 * @returns {function} cancela a inscrição.
 */
const onBoardConnectionChange = function (callback) {
    connectionListeners.push(callback);
    return () => {
        connectionListeners = connectionListeners.filter(cb => cb !== callback);
    };
};

const getBoardLink = () => link;

const isBoardConnected = () => Boolean(link && link.isConnected);

/**
 * Pede ao usuário uma porta serial e conecta nela (precisa ser chamado a
 * partir de um gesto do usuário, ex.: clique de botão).
 * @param {string} boardId - id de uma das placas de lib/boards.js.
 * @returns {Promise<WebSerialLink>} o link já conectado.
 */
const connectSelectedBoard = async function (boardId) {
    if (!isWebSerialSupported()) {
        throw new Error('WEB_SERIAL_UNSUPPORTED');
    }
    const previous = link;
    if (previous && previous.isConnected) {
        await previous.disconnect();
    }
    const newLink = new WebSerialLink();
    // Antes de conectar: o próprio connect() já muda o status, e quem estiver
    // ouvindo precisa saber tanto do "conectou" quanto do "caiu" depois.
    newLink.onStatusChange(() => notifyConnectionChange());
    await newLink.requestAndConnect({baudRate: getBoardBaudRate(boardId)});
    if (boardId === 'esp32') {
        await newLink.setSignals({dataTerminalReady: false, requestToSend: false});
        await delay(350);
    }
    // Só um clique de usuário chama isto por vez; o lint sinaliza qualquer
    // reatribuição de módulo depois de um await como corrida em potencial,
    // mas não há chamadas concorrentes reais aqui.
    // eslint-disable-next-line require-atomic-updates
    link = newLink;
    notifyConnectionChange();
    return newLink;
};

const disconnectBoard = async function () {
    if (link) await link.disconnect();
    notifyConnectionChange();
};

if (typeof window !== 'undefined') {
    window.addEventListener('message', event => {
        if (event && event.data && event.data.type === 'picode:release-serial') {
            disconnectBoard().catch(() => {});
        }
    });
}

/**
 * Reabre a porta já conectada em outro baud (Monitor Serial - ver
 * components/board-monitors/serial-monitor.jsx). O Chrome não deixa a mesma
 * porta aberta em dois baud rates ao mesmo tempo, então é fechar e abrir de
 * novo, guardando a referência da porta antes (mesmo padrão do upload - ver
 * board-upload/upload-sketch.js).
 * @param {number} baudRate - novo baud.
 * @returns {Promise<void>} resolve com a porta já reaberta.
 */
const changeBaudRate = async function (baudRate) {
    if (!link || !link.isConnected || link.baudRate === baudRate) return;
    const port = link.port;
    await link.disconnect();
    await link.connect(port, {baudRate});
    notifyConnectionChange();
};

/**
 * @returns {?number} baud em que a porta está aberta agora, ou null sem conexão.
 */
const getBaudRate = () => (link && link.isConnected ? link.baudRate : null);

/**
 * Escreve texto na placa (o Monitor Serial manda o que a pessoa digitou).
 * @param {string} text - texto a enviar, já com a quebra de linha se precisar.
 * @returns {Promise<void>} resolve quando o driver aceitar os bytes.
 */
const writeToBoard = async function (text) {
    if (!link || !link.isConnected) throw new Error(uiText('A placa não está conectada.'));
    await link.write(new TextEncoder().encode(text));
};

export {
    getBoardLink,
    isBoardConnected,
    onBoardConnectionChange,
    connectSelectedBoard,
    disconnectBoard,
    changeBaudRate,
    getBaudRate,
    writeToBoard
};
