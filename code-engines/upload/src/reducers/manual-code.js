import {RESTORE_EDITOR_STATE} from './editor-state';

const SET_MANUAL_CODE = 'scratch-gui/manual-code/SET_MANUAL_CODE';
const SET_LIBRARY_FILES = 'scratch-gui/manual-code/SET_LIBRARY_FILES';
const SET_SYNTAX_ERROR = 'scratch-gui/manual-code/SET_SYNTAX_ERROR';

// Código digitado à mão no modo texto, um por linguagem (a placa escolhida
// decide qual das duas vale — ver lib/board-code-generator.js).
const initialState = {
    cpp: '',
    micropython: '',
    libraryFiles: [],
    syntaxError: null
};

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case SET_MANUAL_CODE:
        return Object.assign({}, state, {[action.language]: action.code, syntaxError: null});
    case SET_LIBRARY_FILES:
        return Object.assign({}, state, {libraryFiles: action.files});
    case SET_SYNTAX_ERROR:
        return Object.assign({}, state, {syntaxError: action.syntaxError});
    // Carregar um projeto substitui os dois idiomas de uma vez só. Projeto sem
    // nada salvo volta pro vazio, pra não deixar o código de um projeto
    // anterior vazar pro próximo.
    case RESTORE_EDITOR_STATE:
        return Object.assign({}, initialState, action.editorState && action.editorState.manualCode, {
            libraryFiles: [],
            syntaxError: null
        });
    default:
        return state;
    }
};

const setManualCode = function (language, code) {
    return {
        type: SET_MANUAL_CODE,
        language: language,
        code: code
    };
};

const setLibraryFiles = function (files) {
    return {
        type: SET_LIBRARY_FILES,
        files: files
    };
};

const setSyntaxError = function (syntaxError) {
    return {
        type: SET_SYNTAX_ERROR,
        syntaxError: syntaxError
    };
};

export {
    reducer as default,
    initialState as manualCodeInitialState,
    setManualCode,
    setLibraryFiles,
    setSyntaxError
};
