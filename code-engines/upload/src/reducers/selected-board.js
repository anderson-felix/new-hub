import {RESTORE_EDITOR_STATE} from './editor-state';

const SET_SELECTED_BOARD = 'scratch-gui/selected-board/SET_SELECTED_BOARD';

// null = nenhuma placa escolhida ainda; senão é o id de uma das placas de
// lib/boards.js ('piboard', 'arduino-uno', 'arduino-nano', 'esp32').
const initialState = null;

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case SET_SELECTED_BOARD:
        return action.boardId;
    // O projeto carrega a placa pra qual ele foi escrito - é ela que decide os
    // pinos, os blocos e a linguagem do código. Projeto que não guardou placa
    // nenhuma NÃO zera a escolha atual: obrigaria a pessoa a reescolher a placa
    // toda vez que abrisse um projeto antigo.
    case RESTORE_EDITOR_STATE:
        return (action.editorState && action.editorState.selectedBoard) || state;
    default:
        return state;
    }
};

const setSelectedBoard = function (boardId) {
    return {
        type: SET_SELECTED_BOARD,
        boardId: boardId
    };
};

export {
    reducer as default,
    initialState as selectedBoardInitialState,
    setSelectedBoard
};
