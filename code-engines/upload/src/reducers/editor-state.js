// Uma ação só, tratada por vários reducers (manual-code, editor-mode,
// esp32-language e selected-board): carregar um projeto restaura os quatro de
// uma vez, sempre juntos. Ver lib/editor-state-persistence.js, que é quem lê
// esse estado de dentro do projeto.
const RESTORE_EDITOR_STATE = 'scratch-gui/editor-state/RESTORE_EDITOR_STATE';

// editorState é null quando o projeto carregado não tinha nada salvo.
const restoreEditorState = function (editorState) {
    return {
        type: RESTORE_EDITOR_STATE,
        editorState: editorState
    };
};

export {
    RESTORE_EDITOR_STATE,
    restoreEditorState
};
