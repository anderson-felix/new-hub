import {RESTORE_EDITOR_STATE} from './editor-state';

const SET_EDITOR_MODE = 'scratch-gui/editor-mode/SET_EDITOR_MODE';

// 'block' = paleta de blocos (padrão); 'text' = editor de texto livre.
const initialState = 'block';

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case SET_EDITOR_MODE:
        return action.mode;
    // Um projeto salvo no modo texto reabre no modo texto: blocos e texto não
    // coexistem (ver containers/confirm-text-mode-modal.jsx), então abrir em
    // blocos um projeto que só tem código mostraria um workspace vazio.
    // Projeto sem nada salvo é projeto de blocos.
    case RESTORE_EDITOR_STATE:
        return (action.editorState && action.editorState.editorMode) || initialState;
    default:
        return state;
    }
};

const setEditorMode = function (mode) {
    return {
        type: SET_EDITOR_MODE,
        mode: mode
    };
};

export {
    reducer as default,
    initialState as editorModeInitialState,
    setEditorMode
};
