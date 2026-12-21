import PropTypes from 'prop-types';
import React, {useCallback, useState} from 'react';
import ReactModal from 'react-modal';

import styles from './board-monitors.css';

const CLOSE_TIMEOUT_MS = 160;

/**
 * Casca dos monitores: o modal em si, o cabeçalho (ícone colorido + título +
 * subtítulo) e os botões de voltar/fechar. Cada monitor cuida só do seu
 * conteúdo e do seu rodapé.
 *
 * Existe porque os três monitores portados do hub-web repetiam exatamente o
 * mesmo cabeçalho, mudando cor e ícone - e porque o fecha-com-animação precisa
 * do mesmo truque do connect-board-modal (fechar é local, pra a animação de
 * saída rodar antes do desmonte).
 * @param {object} props - ver MonitorShell.propTypes.
 * @returns {React.Element} o modal.
 */
const MonitorShell = ({
    accent, children, footer, headerExtra, icon, isWide, subtitle, title, onBack, onClose
}) => {
    const [isOpen, setIsOpen] = useState(true);
    const [pendingAction, setPendingAction] = useState(null);

    const requestClose = useCallback(action => {
        setPendingAction(() => action);
        setIsOpen(false);
    }, []);
    const handleAfterClose = useCallback(
        () => pendingAction && pendingAction(), [pendingAction]
    );
    const handleClose = useCallback(() => requestClose(onClose), [requestClose, onClose]);
    const handleBack = useCallback(
        () => requestClose(onBack || onClose), [requestClose, onBack, onClose]
    );

    return (
        <ReactModal
            isOpen={isOpen}
            closeTimeoutMS={CLOSE_TIMEOUT_MS}
            onRequestClose={handleClose}
            onAfterClose={handleAfterClose}
            contentLabel={title}
            className={{
                base: isWide ? `${styles.modalContent} ${styles.modalContentWide}` : styles.modalContent,
                afterOpen: styles.modalContentOpen,
                beforeClose: styles.modalContentClosing
            }}
            overlayClassName={{
                base: styles.modalOverlay,
                afterOpen: styles.modalOverlayOpen,
                beforeClose: styles.modalOverlayClosing
            }}
        >
            <div
                className={styles.card}
                data-accent={accent}
            >
                <div className={styles.header}>
                    <span className={styles.headerIcon}>{icon}</span>
                    <span className={styles.headerText}>
                        <span className={styles.title}>{title}</span>
                        <span className={styles.subtitle}>{subtitle}</span>
                    </span>
                    {/* Controles do próprio monitor (o seletor de baud, por
                        exemplo) ficam na mesma linha do título, como na
                        referência - uma linha a menos roubando altura do
                        conteúdo. */}
                    <span className={styles.headerExtra}>{headerExtra}</span>
                    <button
                        className={styles.headerClose}
                        onClick={handleBack}
                    >
                        {'✕'}
                    </button>
                </div>
                {children}
                {footer && <div className={styles.footer}>{footer}</div>}
            </div>
        </ReactModal>
    );
};

MonitorShell.propTypes = {
    // Cor do monitor: vira data-accent e o CSS resolve o resto.
    accent: PropTypes.oneOf(['serial', 'humidity', 'light', 'menu']).isRequired,
    children: PropTypes.node,
    footer: PropTypes.node,
    headerExtra: PropTypes.node,
    icon: PropTypes.node,
    isWide: PropTypes.bool,
    subtitle: PropTypes.node,
    title: PropTypes.node,
    // Fecha voltando pro menu de monitores; sem isto, fecha tudo.
    onBack: PropTypes.func,
    onClose: PropTypes.func.isRequired
};

export default MonitorShell;
