/**
 * A placa que a paleta está mostrando agora.
 *
 * As extensões do Upload Mode são carregadas uma vez, na inicialização da VM
 * (ver lib/vm-manager-hoc.jsx), e o `getInfo()` de cada uma é quem descreve os
 * blocos e os menus. Elas não têm acesso ao Redux — e nem deveriam ter, são
 * código de VM, não de interface. Então a escolha da placa é espelhada aqui
 * num módulo simples: o vm-manager-hoc escreve quando `selectedBoard` muda e
 * chama `extensionManager.refreshBlocks()`, que faz a VM chamar `getInfo()` de
 * novo e reemitir a paleta (BLOCKSINFO_UPDATE, ouvido em containers/blocks.jsx).
 *
 * Nenhum bloco é DESREGISTRADO quando a placa muda: os que a placa não tem
 * saem da paleta via `hideFromPalette`, e assim um projeto montado na PiBoard
 * continua abrindo e gerando código mesmo com uma Uno selecionada.
 */
import {getBoardProfile} from '../boards';

let activeBoardId = null;

/**
 * @param {?string} boardId - id da placa escolhida (ver lib/boards.js).
 * @returns {void}
 */
export const setActiveBoardId = function (boardId) {
    activeBoardId = boardId;
};

/**
 * @returns {object} pinos da placa ativa: `{digitalOut, digitalIn, analog,
 *   pwm, actuator, defaults}`.
 */
export const getActivePins = () => getBoardProfile(activeBoardId).pins;

/**
 * @returns {object} recursos de hardware da placa ativa: `{motors, ldr,
 *   boardButton}`.
 */
export const getActiveFeatures = () => getBoardProfile(activeBoardId).features;
