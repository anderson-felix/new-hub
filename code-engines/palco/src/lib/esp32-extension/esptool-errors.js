import uiText from '../ui-text';
/**
 * Traduz o erro cru do esptool-js para mensagens claras em português.
 */

const HOLD_BOOT = uiText('Segure o botão BOOT da placa enquanto a gravação começa e solte depois de alguns segundos.');
const CHECK_CABLE = uiText('Se repetir, troque o cabo USB (alguns são só de carga) ou a porta — de preferência sem hub.');

const OUT_OF_SYNC = /failed with status (\d+)/i;
const INVALID_HEAD = /invalid head of packet/i;
const TIMEOUT = /timed? ?out|timeout/i;
const NO_SYNC = /failed to sync|couldn't sync|no serial data received/i;

/**
 * @param {string} message - mensagem original do esptool-js.
 * @returns {string} mensagem em português.
 */
export const translateEsptoolError = function (message) {
    const raw = String(message || '');

    const status = OUT_OF_SYNC.exec(raw);
    if (status && Number(status[1]) > 1) {
        return uiText('A gravação foi interrompida no meio: a placa parou de responder do jeito esperado. {0}{1}', uiText('Isso costuma ser a placa reiniciando sozinha (alimentação fraca) ou ruído no cabo. '), CHECK_CABLE);
    }

    if (INVALID_HEAD.test(raw)) {
        return uiText('A placa não entrou em modo de gravação. {0} {1}{2}', HOLD_BOOT, uiText('Feche também qualquer programa que esteja usando a porta (Arduino IDE, monitor serial). '), CHECK_CABLE);
    }

    if (NO_SYNC.test(raw)) {
        return uiText('A placa não respondeu ao pedido de gravação. {0}', HOLD_BOOT);
    }

    if (TIMEOUT.test(raw)) {
        return uiText('A placa demorou demais pra responder. {0} {1}', HOLD_BOOT, CHECK_CABLE);
    }

    return raw;
};
