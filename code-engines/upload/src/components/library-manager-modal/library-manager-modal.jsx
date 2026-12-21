import {defineMessages, FormattedMessage, intlShape, injectIntl} from 'react-intl';
import PropTypes from 'prop-types';
import React, {useCallback, useState} from 'react';
import Box from '../box/box.jsx';
import Modal from '../../containers/modal.jsx';
import {POPULAR_LIBRARIES} from '../../lib/popular-libraries';
import styles from './library-manager-modal.css';

const messages = defineMessages({
    title: {
        defaultMessage: 'Libraries',
        description: 'Title of the modal that lists and manages the attached libraries',
        id: 'codeHub.libraryManagerModal.title'
    },
    remove: {
        defaultMessage: 'Remove library',
        description: 'Title of the button that removes one attached library from the list',
        id: 'codeHub.libraryManagerModal.remove'
    },
    popularModalTitle: {
        defaultMessage: 'Popular libraries',
        description: 'Title of the modal that lists the pre-installed popular libraries the user can pick from',
        id: 'codeHub.libraryManagerModal.popularModalTitle'
    }
});

// Rótulo do botão de cada biblioteca popular (ver PopularLibraryCard abaixo) -
// o mesmo botão alterna entre inserir e remover o #include (ver
// text-code-editor.jsx#handleUsePopularLibrary), então o texto muda pra
// deixar claro que clicar de novo desfaz.
const popularAddedMessage = defineMessages({
    add: {
        defaultMessage: 'Use',
        description: 'Button that inserts the #include for a popular pre-installed library into the code',
        id: 'codeHub.libraryManagerModal.popularAdd'
    },
    added: {
        defaultMessage: 'Remove',
        // eslint-disable-next-line max-len
        description: 'Shown instead of "Use" once that #include is already in the code - clicking it again removes the #include',
        id: 'codeHub.libraryManagerModal.popularAdded'
    }
});

const LibraryIcon = () => (
    <svg
        className={styles.rowIcon}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path
            // eslint-disable-next-line max-len
            d="M3 5.5A1.5 1.5 0 014.5 4h4l1.5 1.5h6A1.5 1.5 0 0117.5 7v7.5A1.5 1.5 0 0116 16H4a1.5 1.5 0 01-1.5-1.5v-9z"
        />
        <path d="M10 9.5v4M8 11.5h4" />
    </svg>
);

const TrashIcon = () => (
    <svg
        className={styles.removeIcon}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M4 6h12M8 6V4.5A1.5 1.5 0 019.5 3h1A1.5 1.5 0 0112 4.5V6" />
        <path d="M5.5 6l0.6 9.5A1.5 1.5 0 007.6 17h4.8a1.5 1.5 0 001.5-1.5L14.5 6" />
    </svg>
);

const AddIcon = () => (
    <svg
        className={styles.addIcon}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
    >
        <path d="M10 4v12M4 10h12" />
    </svg>
);

// Ícone do botão que abre o modal de bibliotecas populares (mesmo livro
// usado nas linhas de "Suas bibliotecas", só que colorido de destaque).
const PopularIcon = () => (
    <svg
        className={styles.popularToggleIcon}
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path
            // eslint-disable-next-line max-len
            d="M3 5.5A1.5 1.5 0 014.5 4h4l1.5 1.5h6A1.5 1.5 0 0117.5 7v7.5A1.5 1.5 0 0116 16H4a1.5 1.5 0 01-1.5-1.5v-9z"
        />
        <path d="M10 9.5v4M8 11.5h4" />
    </svg>
);

// Ícone do selo "já adicionada" num card popular (ver PopularLibraryCard).
const CheckIcon = () => (
    <svg
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M2.5 6.5l2.3 2.3L9.5 3.5" />
    </svg>
);

const OttoIcon = () => (
    <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <rect
            x="5"
            y="6.5"
            width="10"
            height="9"
            rx="2"
        />
        <rect
            x="7.2"
            y="9.8"
            width="1.8"
            height="1.8"
            fill="currentColor"
            stroke="none"
        />
        <rect
            x="11"
            y="9.8"
            width="1.8"
            height="1.8"
            fill="currentColor"
            stroke="none"
        />
        <path d="M10 6.5V4" />
        <circle
            cx="10"
            cy="2.8"
            r="1.3"
            fill="currentColor"
            stroke="none"
        />
    </svg>
);

const ServoIcon = () => (
    <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <rect
            x="4"
            y="8.5"
            width="8"
            height="8"
            rx="1.5"
        />
        <circle
            cx="8"
            cy="7"
            r="2.3"
        />
        <path d="M9.7 5.5L15.3 2.3" />
    </svg>
);

const SonarIcon = () => (
    <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <circle
            cx="7"
            cy="12.5"
            r="2.6"
        />
        <circle
            cx="13"
            cy="12.5"
            r="2.6"
        />
        <path
            d="M5.8 7.8a3 3 0 012.4 0M11.8 7.8a3 3 0 012.4 0"
            strokeWidth="1.8"
        />
    </svg>
);

const ThermometerIcon = () => (
    <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <rect
            x="8.3"
            y="2.8"
            width="3.4"
            height="9"
            rx="1.7"
        />
        <circle
            cx="10"
            cy="14.8"
            r="2.6"
        />
    </svg>
);

const SparkleIcon = () => (
    <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <circle
            cx="10"
            cy="9"
            r="3"
            fill="currentColor"
            stroke="none"
        />
        {/* eslint-disable-next-line max-len */}
        <path d="M10 2v2.2M10 13.8V16M3 9h2.2M14.8 9H17M5.3 4.3l1.6 1.6M13.1 4.3l-1.6 1.6M5.3 13.7l1.6-1.6M13.1 13.7l-1.6-1.6" />
    </svg>
);

const DisplayIcon = () => (
    <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <rect
            x="2.7"
            y="5"
            width="14.6"
            height="9"
            rx="1.5"
        />
        <path d="M5.3 8.3h9.4M5.3 10.7h6" />
    </svg>
);

const DisplayChartIcon = () => (
    <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <rect
            x="3"
            y="4"
            width="14"
            height="11"
            rx="1.5"
        />
        <path d="M6.5 12.5V9M10 12.5V7M13.5 12.5v-4" />
    </svg>
);

const RfidIcon = () => (
    <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <rect
            x="2.2"
            y="6"
            width="10.5"
            height="8"
            rx="1.5"
        />
        <path
            d="M14.8 7a4 4 0 010 6"
            strokeWidth="1.8"
        />
        <path
            d="M16.8 5.3a7 7 0 010 9.4"
            strokeWidth="1.8"
        />
    </svg>
);

// Ícone + cor de cada biblioteca popular (ver lib/popular-libraries.js), uma
// por id. As cores são as mesmas variáveis de categoria que o resto do site
// usa (colors.css) - assim acompanham a troca de tema/accent do usuário em
// vez de ficarem hardcoded.
const LIBRARY_VISUALS = {
    'otto': {color: 'var(--looks-secondary)', icon: OttoIcon},
    'servo': {color: 'var(--motion-primary)', icon: ServoIcon},
    'ultrasonic': {color: 'var(--sound-primary)', icon: SonarIcon},
    'dht': {color: 'var(--data-primary)', icon: ThermometerIcon},
    'neopixel': {color: 'var(--pen-primary)', icon: SparkleIcon},
    'lcd-i2c': {color: 'var(--control-primary)', icon: DisplayIcon},
    'oled': {color: 'var(--looks-secondary)', icon: DisplayChartIcon},
    'rfid': {color: 'var(--red-primary)', icon: RfidIcon}
};

const ADDED_COLOR = 'var(--pen-primary)';

// Uma linha por biblioteca anexada (.zip pra Arduino, .py pra MicroPython),
// com nome (truncado se longo) e
// botão de remover. `data-index` no botão (em vez de um closure
// `() => onRemove(index)` por linha) é lido por `onRemove` no container -
// mesmo motivo do onChange do input de arquivo abaixo: este projeto proíbe
// handler criado na hora dentro de JSX (react/jsx-no-bind).
const LibraryRow = ({intl, file, index, onRemove}) => (
    <li className={styles.row}>
        <LibraryIcon />
        <span
            className={styles.rowName}
            title={file.name}
        >
            {file.name}
        </span>
        <button
            className={styles.removeButton}
            data-index={index}
            title={intl.formatMessage(messages.remove)}
            onClick={onRemove}
        >
            <TrashIcon />
        </button>
    </li>
);

LibraryRow.propTypes = {
    file: PropTypes.instanceOf(File).isRequired,
    index: PropTypes.number.isRequired,
    intl: intlShape.isRequired,
    onRemove: PropTypes.func
};

// Um card por biblioteca pré-instalada no backend (ver lib/popular-libraries.js)
// - diferente de LibraryRow, não representa um File anexado: o próprio card
// é o botão que insere (ou remove) o #include certo no código (ver
// text-code-editor.jsx#handleUsePopularLibrary), nada é enviado pro
// compilador além do código em si. Visual no estilo dos cards de
// extensão/costume do site (library-item.css): ícone colorido por
// categoria flutuando sobre o card + faixa de nome/ação.
const PopularLibraryCard = ({intl, library, isAdded, onUse}) => {
    const visual = LIBRARY_VISUALS[library.id];
    const Icon = visual.icon;
    return (
        <button
            className={styles.popularCard}
            data-added={isAdded}
            data-header={library.header}
            title={library.description}
            onClick={onUse}
        >
            {isAdded && (
                <span className={styles.addedBadge}>
                    <CheckIcon />
                </span>
            )}
            <span
                className={styles.popularBadge}
                style={{background: visual.color}}
            >
                <Icon />
            </span>
            <span className={styles.popularCardName}>{library.name}</span>
            <span
                className={styles.popularCardFooter}
                style={{background: isAdded ? ADDED_COLOR : visual.color}}
            >
                {intl.formatMessage(isAdded ? popularAddedMessage.added : popularAddedMessage.add)}
            </span>
        </button>
    );
};

PopularLibraryCard.propTypes = {
    intl: intlShape.isRequired,
    isAdded: PropTypes.bool,
    library: PropTypes.shape({
        description: PropTypes.string,
        header: PropTypes.string,
        id: PropTypes.string,
        name: PropTypes.string
    }).isRequired,
    onUse: PropTypes.func
};

const LibraryManagerModal = ({
    intl, libraries, accept, fileExtensionLabel, showPopularLibraries, code, onAdd, onRemove, onUsePopularLibrary,
    onRequestClose
}) => {
    // A grade de 8 cards populares vive num segundo modal, aberto sob
    // demanda - por padrão o modal de "Bibliotecas" só mostra "Suas
    // bibliotecas" (bem mais compacto), e só cresce se o usuário pedir.
    const [isPopularModalOpen, setIsPopularModalOpen] = useState(false);
    const handleOpenPopularModal = useCallback(() => {
        setIsPopularModalOpen(true);
    }, []);
    const handleClosePopularModal = useCallback(() => {
        setIsPopularModalOpen(false);
    }, []);
    return (
        <React.Fragment>
            <Modal
                className={styles.modalContent}
                contentLabel={intl.formatMessage(messages.title)}
                id="libraryManagerModal"
                onRequestClose={onRequestClose}
            >
                <Box className={styles.body}>
                    <div className={styles.scrollArea}>
                        {showPopularLibraries && (
                            <button
                                className={styles.popularToggle}
                                onClick={handleOpenPopularModal}
                            >
                                <PopularIcon />
                                <span className={styles.sectionTitle}>
                                    <FormattedMessage
                                        defaultMessage="Popular libraries (already installed)"
                                        // eslint-disable-next-line max-len
                                        description="Header of the section listing pre-installed libraries the user can insert with one click"
                                        id="codeHub.libraryManagerModal.popularTitle"
                                    />
                                </span>
                            </button>
                        )}
                        <p className={styles.sectionTitle}>
                            <FormattedMessage
                                defaultMessage="Your libraries"
                                description="Header of the section listing libraries the user attached manually"
                                id="codeHub.libraryManagerModal.yoursTitle"
                            />
                        </p>
                        <div className={styles.attachedArea}>
                            {libraries.length === 0 ? (
                                <p className={styles.emptyMessage}>
                                    <FormattedMessage
                                        // eslint-disable-next-line max-len
                                        defaultMessage="No library added yet. Libraries attached here are sent together with your code."
                                        // eslint-disable-next-line max-len
                                        description="Shown in the library manager modal when no library has been attached"
                                        id="codeHub.libraryManagerModal.empty"
                                    />
                                </p>
                            ) : (
                                <ul className={styles.list}>
                                    {libraries.map((file, index) => (
                                        <LibraryRow
                                            // eslint-disable-next-line react/no-array-index-key
                                            key={`${file.name}-${file.size}-${index}`}
                                            file={file}
                                            index={index}
                                            intl={intl}
                                            onRemove={onRemove}
                                        />
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                    <label
                        className={styles.addButton}
                        htmlFor="library-manager-modal-input"
                    >
                        <AddIcon />
                        <FormattedMessage
                            defaultMessage="Add library ({extension})"
                            // eslint-disable-next-line max-len
                            description="Button inside the library manager modal that opens the file picker to attach libraries; {extension} is '.zip' (Arduino) or '.py' (MicroPython)"
                            id="codeHub.libraryManagerModal.add"
                            values={{extension: fileExtensionLabel}}
                        />
                        <input
                            id="library-manager-modal-input"
                            className={styles.hiddenInput}
                            type="file"
                            accept={accept}
                            multiple
                            onChange={onAdd}
                        />
                    </label>
                </Box>
            </Modal>
            {showPopularLibraries && isPopularModalOpen && (
                <Modal
                    className={styles.popularModalContent}
                    contentLabel={intl.formatMessage(messages.popularModalTitle)}
                    id="popularLibrariesModal"
                    onRequestClose={handleClosePopularModal}
                >
                    <Box className={styles.popularModalBody}>
                        <div className={styles.popularGrid}>
                            {POPULAR_LIBRARIES.map(library => (
                                <PopularLibraryCard
                                    key={library.id}
                                    intl={intl}
                                    isAdded={code.includes(library.header)}
                                    library={library}
                                    onUse={onUsePopularLibrary}
                                />
                            ))}
                        </div>
                    </Box>
                </Modal>
            )}
        </React.Fragment>
    );
};

LibraryManagerModal.propTypes = {
    accept: PropTypes.string,
    code: PropTypes.string,
    fileExtensionLabel: PropTypes.string,
    intl: intlShape.isRequired,
    libraries: PropTypes.arrayOf(PropTypes.instanceOf(File)).isRequired,
    onAdd: PropTypes.func,
    onRemove: PropTypes.func,
    onRequestClose: PropTypes.func,
    onUsePopularLibrary: PropTypes.func,
    showPopularLibraries: PropTypes.bool
};

LibraryManagerModal.defaultProps = {
    code: ''
};

export default injectIntl(LibraryManagerModal);
