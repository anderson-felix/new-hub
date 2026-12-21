import {connect} from 'react-redux';

import ConnectBoardModalComponent from '../components/connect-board-modal/connect-board-modal.jsx';
import {closeConnectBoardModal} from '../reducers/modals';
import {setSelectedBoard} from '../reducers/selected-board';
import {getIncompatibleExtensions, removeExtension} from '../lib/board-extensions';
import log from '../lib/log';

// Escolher a placa só guarda a escolha (pra API de compilação e pro botão
// "Conectar" saberem qual usar); NÃO carrega a extensão piboard/esp32, que
// injetaria a categoria de blocos de controle remoto ao vivo dela na
// paleta — um recurso à parte do Upload Mode.
//
// A exceção é a extensão que não serve pra placa nova (Artbot num ESP32, por
// exemplo): o modal avisa antes, e quem confirma chega aqui pra ela ser
// removida junto com os blocos dela (ver lib/board-extensions.js).
const mapStateToProps = state => ({
    vm: state.scratchGui.vm
});

const mapDispatchToProps = dispatch => ({
    onClose: () => dispatch(closeConnectBoardModal()),
    dispatchSelectBoard: boardId => {
        dispatch(setSelectedBoard(boardId));
        dispatch(closeConnectBoardModal());
    }
});

const mergeProps = (stateProps, dispatchProps) => ({
    onClose: dispatchProps.onClose,
    incompatibleExtensionsFor: boardId => getIncompatibleExtensions(stateProps.vm, boardId),
    onSelectBoard: boardId => {
        for (const extension of getIncompatibleExtensions(stateProps.vm, boardId)) {
            removeExtension(stateProps.vm, extension.extensionId).catch(e => log.error(e));
        }
        dispatchProps.dispatchSelectBoard(boardId);
    }
});

export default connect(
    mapStateToProps,
    mapDispatchToProps,
    mergeProps
)(ConnectBoardModalComponent);
