/**
 * Utilitários de baixo nível para o upload de firmware (Intel HEX). Porta
 * direta de `hub-web/src/_base/lib/byteUtils.ts`.
 */

export const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Converte texto no formato Intel HEX (`:LLAAAATT[DD...]CC` por linha) num
 * array plano de bytes da flash, preenchendo buracos com 0xFF (padrão AVR
 * apagado).
 * @param {string} text - conteúdo do arquivo .hex.
 * @returns {number[]} bytes da imagem de flash.
 */
export const parseHexFile = function (text) {
    const bytes = [];
    const lines = text.split(/\r?\n/);

    for (const line of lines) {
        if (!line.startsWith(':')) continue;

        const len = parseInt(line.substring(1, 3), 16);
        const addr = parseInt(line.substring(3, 7), 16);
        const type = parseInt(line.substring(7, 9), 16);

        if (type === 1) break; // Fim do arquivo (EOF)

        for (let i = 0; i < len; i++) {
            bytes[addr + i] = parseInt(line.substring(9 + (i * 2), 11 + (i * 2)), 16);
        }
    }

    const maxAddr = bytes.length;
    for (let i = 0; i < maxAddr; i++) {
        if (typeof bytes[i] === 'undefined') bytes[i] = 0xFF;
    }

    return bytes;
};

/**
 * Decodifica uma string base64 (ex.: o campo `binary` de Esp32CompileResponse)
 * pros bytes crus da imagem de flash do ESP32, prontos pro esptool-js.
 * @param {string} base64 - conteúdo codificado em base64.
 * @returns {Uint8Array} bytes decodificados.
 */
export const base64ToUint8Array = function (base64) {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
};
