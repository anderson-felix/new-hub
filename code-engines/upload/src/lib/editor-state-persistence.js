// Guarda DENTRO do próprio projeto o estado do editor que não vive na VM: o
// código digitado à mão, o modo (blocos x texto), a placa escolhida e, no
// ESP32, a linguagem. Tudo num comentário escondido no Stage - o mesmo truque
// que o runtime do TurboWarp usa pras configurações dele (COMMENT_CONFIG_MAGIC
// / "_twconfig_" em scratch-vm/src/engine/runtime.js). Comentários de target já
// são serializados como parte normal do project.json, então isto atravessa de
// graça todos os caminhos de salvar/carregar que já existem (baixar .sb3,
// salvar em arquivo aberto, restore point, autosave) sem precisar mexer em
// nenhum deles.
//
// Por que o modo e a placa vão junto com o código: blocos e texto não coexistem
// (trocar de modo apaga o outro lado - ver containers/confirm-text-mode-modal.jsx),
// e qual buffer de código aparece depende da placa + linguagem (ver languageFor
// em containers/text-code-editor.jsx). Salvar só o texto faria um projeto de
// ESP32/MicroPython reabrir em modo bloco, sem placa, mostrando o buffer de C++
// vazio - ou seja, parecendo que o código se perdeu.
const EDITOR_STATE_MAGIC = ' // _codehubeditorstate_';

// Ações que mexem em algum pedaço desse estado. RESTORE_EDITOR_STATE fica de
// fora de propósito: ele vem da leitura do projeto recém-carregado, e
// reescrever o comentário aqui marcaria como "alterado" um projeto que acabou
// de ser aberto.
const PERSISTED_ACTIONS = [
    'scratch-gui/manual-code/SET_MANUAL_CODE',
    'scratch-gui/editor-mode/SET_EDITOR_MODE',
    'scratch-gui/esp32-language/SET_ESP32_LANGUAGE',
    'scratch-gui/selected-board/SET_SELECTED_BOARD'
];

const findEditorStateComment = vm => {
    const stage = vm && vm.runtime && vm.runtime.getTargetForStage();
    if (!stage) return null;
    for (const comment of Object.values(stage.comments)) {
        if (comment.text.endsWith(EDITOR_STATE_MAGIC)) return comment;
    }
    return null;
};

const writeEditorStateToProject = (vm, editorState) => {
    const stage = vm && vm.runtime && vm.runtime.getTargetForStage();
    if (!stage) return;
    const text = `${JSON.stringify(editorState)}${EDITOR_STATE_MAGIC}`;
    const existing = findEditorStateComment(vm);
    if (existing) {
        if (existing.text === text) return;
        existing.text = text;
    } else {
        const randomPart = Math.random().toString(36);
        const id = `editorstate-${Date.now()}-${randomPart.slice(2)}`;
        // minimized: true - esse comentário é só um porta-malas de dado, não
        // faz sentido aparecer aberto no workspace de blocos.
        stage.createComment(id, null, text, 0, 0, 350, 170, true);
    }
    // É o mesmo evento que os blocos disparam quando mudam: marca o projeto
    // como alterado, o que agenda autosave/restore point e liga o aviso de
    // sair sem salvar. Antes disso, escrever código no modo texto não contava
    // como mexer no projeto.
    vm.runtime.emitProjectChanged();
};

// Devolve null quando o projeto não tem nada salvo (projeto novo, ou feito
// antes desta mudança) - ver os reducers, que tratam isso como "volta pro
// padrão, mas não mexe na placa que a pessoa já escolheu".
const readEditorStateFromProject = vm => {
    const comment = findEditorStateComment(vm);
    if (!comment) return null;
    const jsonText = comment.text.slice(0, comment.text.length - EDITOR_STATE_MAGIC.length);
    try {
        const parsed = JSON.parse(jsonText);
        if (parsed && typeof parsed === 'object') return parsed;
    } catch (e) {
        // Comentário corrompido ou editado à mão - segue com o padrão.
    }
    return null;
};

// Um só lugar cuidando da escrita, em vez de cada container que mexe no estado
// ter que lembrar de espelhar no projeto (são quatro: editor de texto, modal de
// troca de modo, modal de placa e o seletor de linguagem do ESP32).
const editorStatePersistenceMiddleware = store => next => action => {
    const result = next(action);
    if (PERSISTED_ACTIONS.includes(action.type)) {
        const state = store.getState().scratchGui;
        writeEditorStateToProject(state.vm, {
            manualCode: {
                cpp: state.manualCode.cpp,
                micropython: state.manualCode.micropython
            },
            editorMode: state.editorMode,
            esp32Language: state.esp32Language,
            selectedBoard: state.selectedBoard
        });
    }
    return result;
};

export {
    readEditorStateFromProject,
    editorStatePersistenceMiddleware
};
