import {defineMessages, FormattedMessage, intlShape, injectIntl} from 'react-intl';
import PropTypes from 'prop-types';
import React, {useCallback, useState} from 'react';
import ReactModal from 'react-modal';

import CloseButton from '../close-button/close-button.jsx';
import {BOARDS, getBoardName} from '../../lib/boards';
import piboardIllustrationURI from './piboard-illustration.svg';
import arduinoUnoIllustrationURI from './arduino-uno-illustration.svg';
import arduinoNanoIllustrationURI from './arduino-nano-illustration.svg';
import esp32IllustrationURI from './esp32-illustration.svg';
import styles from './connect-board-modal.css';

const CLOSE_TIMEOUT_MS = 160;

// A foto de cada placa mora aqui, e não em lib/boards.js: aquele arquivo é
// dado puro (é lido por libs que não têm nada a ver com a interface), e
// importar .svg lá amarraria o webpack/file-loader a ele.
const ILLUSTRATIONS = {
    'piboard': piboardIllustrationURI,
    'arduino-uno': arduinoUnoIllustrationURI,
    'arduino-nano': arduinoNanoIllustrationURI,
    'esp32': esp32IllustrationURI
};

const messages = defineMessages({
    title: {
        defaultMessage: 'Connect a board',
        description: 'Title of the board connection modal',
        id: 'codeHub.connectBoardModal.title'
    }
});

const ConnectBoardModal = ({intl, incompatibleExtensionsFor, onClose, onSelectBoard}) => {
    // Closing is driven locally so the exit animation can play before the
    // modal actually unmounts (react-modal keeps rendering for
    // closeTimeoutMS while the "before-close" class is applied).
    const [isOpen, setIsOpen] = useState(true);
    const [pendingAction, setPendingAction] = useState(null);
    // Qual card foi clicado: só pra ele "afundar" enquanto o modal sai, em
    // vez de os quatro saírem iguais (ver .option[data-picked]).
    const [pickedBoard, setPickedBoard] = useState(null);

    const requestClose = useCallback(action => {
        setPendingAction(() => action);
        setIsOpen(false);
    }, []);
    const handleRequestClose = useCallback(
        () => requestClose(onClose), [requestClose, onClose]
    );
    const handleAfterClose = useCallback(
        () => pendingAction && pendingAction(), [pendingAction]
    );
    // Quando a placa escolhida não serve pra uma extensão que já está no
    // projeto (Artbot num ESP32, por exemplo), o modal não fecha: vira um
    // passo de aviso, porque continuar apaga blocos do projeto. Guarda a lista
    // de extensões afetadas e a placa que estava sendo escolhida.
    const [warning, setWarning] = useState(null);

    // Um handler só pros quatro cards (o id vem do data-attribute do botão):
    // um `() => onSelectBoard(id)` por card seria uma função nova a cada
    // render, que é justamente o que o jsx-no-bind evita.
    const handleSelectBoard = useCallback(event => {
        const boardId = event.currentTarget.dataset.boardId;
        const incompatible = incompatibleExtensionsFor(boardId);
        if (incompatible.length > 0) {
            setWarning({boardId, extensions: incompatible});
            return;
        }
        setPickedBoard(boardId);
        requestClose(() => onSelectBoard(boardId));
    }, [requestClose, onSelectBoard, incompatibleExtensionsFor]);

    const handleConfirmWarning = useCallback(() => {
        setPickedBoard(warning.boardId);
        requestClose(() => onSelectBoard(warning.boardId));
    }, [requestClose, onSelectBoard, warning]);

    const handleCancelWarning = useCallback(() => setWarning(null), []);

    return (
        <ReactModal
            isOpen={isOpen}
            closeTimeoutMS={CLOSE_TIMEOUT_MS}
            onRequestClose={handleRequestClose}
            onAfterClose={handleAfterClose}
            contentLabel={intl.formatMessage(messages.title)}
            className={{
                base: styles.modalContent,
                afterOpen: styles.modalContentOpen,
                beforeClose: styles.modalContentClosing
            }}
            overlayClassName={{
                base: styles.modalOverlay,
                afterOpen: styles.modalOverlayOpen,
                beforeClose: styles.modalOverlayClosing
            }}
        >
            {/* SIZE_LARGE: o "pequeno" tem 0,825rem - some num modal deste
                tamanho e é quase impossível de acertar no clique. */}
            <CloseButton
                className={styles.closeButton}
                size={CloseButton.SIZE_LARGE}
                onClick={handleRequestClose}
            />
            <div className={styles.header}>
                <h2 className={styles.title}>
                    {warning ? (
                        <FormattedMessage
                            defaultMessage="This board doesn't support {extensions}"
                            // eslint-disable-next-line max-len
                            description="Title of the warning shown when the chosen board does not support a loaded extension"
                            id="codeHub.connectBoardModal.incompatibleTitle"
                            values={{extensions: warning.extensions.map(e => e.name).join(', ')}}
                        />
                    ) : (
                        <FormattedMessage {...messages.title} />
                    )}
                </h2>
                <p className={styles.intro}>
                    {warning ? (
                        <FormattedMessage
                            // eslint-disable-next-line max-len
                            defaultMessage="Switching to {board} removes this extension and deletes its blocks from the project. This cannot be undone."
                            // eslint-disable-next-line max-len
                            description="What happens when switching to a board that does not support a loaded extension"
                            id="codeHub.connectBoardModal.incompatibleWarning"
                            values={{board: getBoardName(warning.boardId)}}
                        />
                    ) : (
                        <FormattedMessage
                            defaultMessage="Which board do you want to connect to?"
                            description="Instruction shown above the board choices"
                            id="codeHub.connectBoardModal.intro"
                        />
                    )}
                </p>
            </div>
            {warning && (
                <div className={styles.warningActions}>
                    <button
                        className={styles.cancelButton}
                        onClick={handleCancelWarning}
                    >
                        <FormattedMessage
                            defaultMessage="Choose another board"
                            description="Button that goes back to the board list instead of removing the extension"
                            id="codeHub.connectBoardModal.chooseAnother"
                        />
                    </button>
                    <button
                        className={styles.confirmButton}
                        onClick={handleConfirmWarning}
                    >
                        <FormattedMessage
                            defaultMessage="Remove and continue"
                            description="Button that confirms removing the incompatible extension and switching boards"
                            id="codeHub.connectBoardModal.removeAndContinue"
                        />
                    </button>
                </div>
            )}
            {/* Só o nome da placa: a linguagem (C++ ou MicroPython) não é
                escolhida aqui, e sim no editor de texto - ver
                reducers/esp32-language.js. A lista vem de lib/boards.js, que
                é onde uma placa nova entra. */}
            <div
                className={styles.options}
                hidden={Boolean(warning)}
            >
                {BOARDS.map(board => (
                    <button
                        key={board.id}
                        className={styles.option}
                        data-board-id={board.id}
                        data-picked={pickedBoard === board.id}
                        onClick={handleSelectBoard}
                    >
                        <span className={styles.optionIllustration}>
                            <img
                                className={styles.optionIcon}
                                src={ILLUSTRATIONS[board.id]}
                                draggable={false}
                                alt=""
                            />
                        </span>
                        <span className={styles.optionTitle}>{board.name}</span>
                    </button>
                ))}
            </div>
        </ReactModal>
    );
};

ConnectBoardModal.propTypes = {
    // Recebe o id da placa e devolve as extensões carregadas que não servem
    // nela (ver lib/board-extensions.js).
    incompatibleExtensionsFor: PropTypes.func.isRequired,
    intl: intlShape.isRequired,
    onClose: PropTypes.func,
    onSelectBoard: PropTypes.func
};

export default injectIntl(ConnectBoardModal);
