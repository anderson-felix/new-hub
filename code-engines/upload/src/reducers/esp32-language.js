import {RESTORE_EDITOR_STATE} from './editor-state';

const SET_ESP32_LANGUAGE = 'scratch-gui/esp32-language/SET_ESP32_LANGUAGE';

// Só importa no MODO TEXTO com selectedBoard === 'esp32': lá a pessoa escolhe
// entre C++/Arduino (compila via /compileEsp32 e grava com esptool-js) e
// MicroPython (interpretado, upload direto) - ver
// lib/board-upload/upload-esp32-sketch.js e text-code-editor.jsx. O modo
// BLOCO não passa por aqui: ele sempre gera MicroPython pro ESP32 (ver
// lib/board-code-generator.js).
//
// C++ é o padrão por ser a primeira opção do seletor; quem vem do modo bloco
// entra em MicroPython, porque é a linguagem do código que veio junto (ver
// containers/confirm-text-mode-modal.jsx).
const initialState = 'cpp';

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case SET_ESP32_LANGUAGE:
        return action.language;
    // Sem valor salvo (projeto antigo, ou feito quando isto ainda não era
    // guardado) mantém o que está valendo em vez de voltar pro padrão: a
    // escolha atual da pessoa é um palpite melhor do que 'cpp' fixo.
    case RESTORE_EDITOR_STATE:
        return (action.editorState && action.editorState.esp32Language) || state;
    default:
        return state;
    }
};

const setEsp32Language = function (language) {
    return {
        type: SET_ESP32_LANGUAGE,
        language: language
    };
};

export {
    reducer as default,
    initialState as esp32LanguageInitialState,
    setEsp32Language
};
