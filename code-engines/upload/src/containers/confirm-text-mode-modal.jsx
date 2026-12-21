import {connect} from 'react-redux';

import ConfirmTextModeModalComponent from '../components/confirm-text-mode-modal/confirm-text-mode-modal.jsx';
import {closeConfirmTextModeModal} from '../reducers/modals';
import {setEditorMode} from '../reducers/editor-mode';
import {setManualCode} from '../reducers/manual-code';
import {setEsp32Language} from '../reducers/esp32-language';
import {generateBoardCode, padCodeToMinLines} from '../lib/board-code-generator';
import {clearWorkspaceBlocks} from '../lib/clear-workspace-blocks';
import log from '../lib/log';

const mapStateToProps = state => ({
    vm: state.scratchGui.vm,
    selectedBoard: state.scratchGui.selectedBoard
});

const mapDispatchToProps = dispatch => ({
    onCancel: () => dispatch(closeConfirmTextModeModal()),
    // Guarda uma foto do código gerado até aqui (pra não começar do zero),
    // apaga os blocos e troca pro modo texto.
    onConfirm: (vm, selectedBoard) => {
        try {
            const {code, language} = generateBoardCode(vm, selectedBoard);
            dispatch(setManualCode(language, padCodeToMinLines(code)));
            // O editor de texto do ESP32 abre em C++ por padrão, mas o que
            // veio dos blocos é MicroPython (ver board-code-generator.js) -
            // sem isto a pessoa cairia num arquivo C++ vazio e a tradução dos
            // blocos ficaria escondida na outra aba.
            if (selectedBoard === 'esp32') dispatch(setEsp32Language(language));
        } catch (err) {
            log.error(err);
        }
        clearWorkspaceBlocks(vm);
        dispatch(setEditorMode('text'));
        dispatch(closeConfirmTextModeModal());
    }
});

const mergeProps = (stateProps, dispatchProps) => ({
    onCancel: dispatchProps.onCancel,
    onConfirm: () => dispatchProps.onConfirm(stateProps.vm, stateProps.selectedBoard)
});

export default connect(
    mapStateToProps,
    mapDispatchToProps,
    mergeProps
)(ConfirmTextModeModalComponent);
