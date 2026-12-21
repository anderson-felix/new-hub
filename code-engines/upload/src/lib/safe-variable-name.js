/**
 * Nome de variável/lista que sobrevive à viagem até a placa.
 *
 * No Upload Mode o nome não é só um rótulo na tela: ele vira um identificador
 * no código gerado (`int minha_variavel;` em C++, `minha_variavel = 0` em
 * MicroPython). Os geradores trocam tudo que não é letra, número ou "_" por
 * "_" (ver cpp-generator/core.js e micropython-generator/core.js#sanitizeName),
 * então "coração" virava "cora__o" - ilegível e, pior, colidível: "maçã" e
 * "maca" acabariam no mesmo identificador e uma variável sobrescreveria a
 * outra silenciosamente.
 *
 * Por isso o acento é resolvido AQUI, na hora de digitar, e não lá no fim:
 * a letra é mantida sem o acento ("coração" -> "coracao"), e o que não tem
 * equivalente é descartado. O espaço continua valendo, porque é o gerador que
 * o transforma em "_" sem ambiguidade.
 */

// Intervalo dos sinais diacríticos combinantes (acentos, til, cedilha) que a
// normalização NFD separa da letra.
const COMBINING_MARKS = /[̀-ͯ]/g;
const NOT_ALLOWED = /[^a-zA-Z0-9_ ]/g;

/**
 * @param {string} rawName - o que a pessoa digitou.
 * @returns {string} nome só com letras sem acento, números, "_" e espaço.
 */
export const toSafeVariableName = function (rawName) {
    return String(rawName || '')
        .normalize('NFD')
        .replace(COMBINING_MARKS, '')
        .replace(NOT_ALLOWED, '');
};

/**
 * @param {string} rawName - o que a pessoa digitou.
 * @returns {boolean} `true` se o nome tem algo que precisaria ser trocado.
 */
export const hasUnsafeCharacters = function (rawName) {
    return toSafeVariableName(rawName) !== String(rawName || '');
};
