/**
 * A instância viva da extensão Vision Lab.
 *
 * O scratch-vm guarda as extensões carregadas atrás do seu despachante
 * interno: dá pra chamar métodos por mensagem, mas não pra pegar o objeto. E o
 * modal Monitores precisa do objeto - é ele que tem a câmera, o modelo e a
 * janela de reconhecimento (ver components/board-monitors/camera-monitor.jsx).
 *
 * Então a extensão se registra aqui ao ser construída, do mesmo jeito que a
 * conexão com a placa vive num singleton em lib/board-connection.js.
 */
let instance = null;

/**
 * @param {object} extension - a instância da extensão, na construção dela.
 * @returns {void}
 */
export const setMlVisionExtension = function (extension) {
    instance = extension;
};

/**
 * @returns {?object} a extensão, ou null se ela ainda não foi adicionada ao
 *   projeto pelo "Adicionar Extensão".
 */
export const getMlVisionExtension = () => instance;
