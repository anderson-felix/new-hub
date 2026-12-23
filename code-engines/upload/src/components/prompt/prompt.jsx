import classNames from 'classnames';
import { defineMessages, FormattedMessage } from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';

import Box from '../box/box.jsx';
import Modal from '../../containers/modal.jsx';

import styles from './prompt.css';
import { SCRATCH_MAX_CLOUD_VARIABLES } from '../../lib/tw-cloud-limits.js';
import isScratchDesktop from '../../lib/isScratchDesktop.js';
import uiText from '../../lib/ui-text';


const messages = defineMessages({
    forAllSpritesMessage: {
        defaultMessage: 'For all sprites',
        description: 'Option message when creating a variable for making it available to all sprites',
        id: 'gui.gui.variableScopeOptionAllSprites'
    },
    forThisSpriteMessage: {
        defaultMessage: 'For this sprite only',
        description: 'Option message when creating a varaible for making it only available to the current sprite',
        id: 'gui.gui.variableScopeOptionSpriteOnly'
    },
    cloudVarOptionMessage: {
        defaultMessage: 'Cloud variable (stored on server)',
        description: 'Option message when creating a variable for making it a cloud variable, a variable that is stored on the server', /* eslint-disable-line max-len */
        id: 'gui.gui.cloudVariableOption'
    },
    availableToAllSpritesMessage: {
        defaultMessage: 'This variable will be available to all sprites.',
        description: 'A message that displays in a variable modal when the stage is selected indicating ' +
            'that the variable being created will available to all sprites.',
        id: 'gui.gui.variablePromptAllSpritesMessage'
    },
    listAvailableToAllSpritesMessage: {
        defaultMessage: 'This list will be available to all sprites.',
        description: 'A message that displays in a list modal when the stage is selected indicating ' +
            'that the list being created will available to all sprites.',
        id: 'gui.gui.listPromptAllSpritesMessage'
    }
});

const Packager = () => (
    <a
        href="https://packager.turbowarp.org"
        target="_blank"
        rel="noopener noreferrer"
    >
        {/* Should not be translated */}
        {'TurboWarp Packager'}
    </a>
);

const PromptComponent = props => {
    // Only show "QUEM É ELA?" (type) and "PARA QUEM?" (scope) if it's a variable creation prompt
    // We can infer this from showVariableOptions being true.
    return (
        <Modal
            className={styles.modalContent}
            contentLabel={props.title}
            onRequestClose={props.onCancel}
            id="promptModal"
            headerClassName={styles.header}
        >
            <Box className={styles.body}>
                <Box className={styles.sectionLabel}>
                    {props.label}
                </Box>
                <Box>
                    {/* Controlado (value, não defaultValue): é o que permite
                        devolver pro campo o nome já sem acento enquanto a
                        pessoa digita - ver containers/prompt.jsx#handleChange. */}
                    <input
                        autoFocus
                        className={styles.variableNameTextInput}
                        name={props.label}
                        value={props.value}
                        onChange={props.onChange}
                        onFocus={props.onFocus}
                        onKeyPress={props.onKeyPress}
                    />
                </Box>
                {props.didRemoveCharacters && (
                    <Box className={styles.nameHint}>
                        <FormattedMessage
                            // eslint-disable-next-line max-len
                            defaultMessage="The name becomes code on the board: use letters without accents, numbers and spaces."
                            description="Hint shown when the typed variable name had accents or symbols removed"
                            id="codeHub.prompt.nameHint"
                        />
                    </Box>
                )}

                {props.showVariableOptions && !props.showListMessage ? (
                    <Box>
                        <Box className={styles.sectionLabel}>
                            Qual o tipo dela?
                        </Box>
                        <Box className={styles.optionsRow}>
                            <div
                                className={classNames(styles.typeButton, {
                                    [styles.activeOrange]: props.dataType === 'number'
                                })}
                                onClick={() => props.onTypeOptionSelection('number')}
                            >
                                <div className={styles.typeIcon}>123</div>
                                <div className={styles.typeLabel}>{uiText('Numérico')}</div>
                            </div>
                            <div
                                className={classNames(styles.typeButton, {
                                    [styles.activeOrange]: props.dataType === 'text'
                                })}
                                onClick={() => props.onTypeOptionSelection('text')}
                            >
                                <div className={styles.typeIcon}>Abc</div>
                                <div className={styles.typeLabel}>{uiText('Texto')}</div>
                            </div>
                        </Box>
                    </Box>
                ) : null}



                <Box className={styles.buttonRow}>
                    <button
                        className={styles.cancelButton}
                        onClick={props.onCancel}
                    >
                        {uiText('Cancelar')}
                    </button>
                    <button
                        className={styles.okButton}
                        onClick={props.onOk}
                    >
                        <svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor">
                            <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425a.247.247 0 0 1 .02-.022Z" />
                        </svg>
                        {uiText('Criar')}
                    </button>
                </Box>
            </Box>
        </Modal>
    );
};

PromptComponent.propTypes = {
    isAddingCloudVariableScratchSafe: PropTypes.bool.isRequired,
    canAddCloudVariable: PropTypes.bool.isRequired,
    cloudSelected: PropTypes.bool.isRequired,
    defaultValue: PropTypes.string,
    globalSelected: PropTypes.bool.isRequired,
    dataType: PropTypes.string.isRequired,
    isStage: PropTypes.bool.isRequired,
    showListMessage: PropTypes.bool.isRequired,
    didRemoveCharacters: PropTypes.bool,
    label: PropTypes.string.isRequired,
    value: PropTypes.string,
    onCancel: PropTypes.func.isRequired,
    onChange: PropTypes.func.isRequired,
    onCloudVarOptionChange: PropTypes.func,
    onFocus: PropTypes.func.isRequired,
    onKeyPress: PropTypes.func.isRequired,
    onOk: PropTypes.func.isRequired,
    onScopeOptionSelection: PropTypes.func.isRequired,
    onTypeOptionSelection: PropTypes.func.isRequired,
    showCloudOption: PropTypes.bool.isRequired,
    showVariableOptions: PropTypes.bool.isRequired,
    title: PropTypes.string.isRequired
};

export default PromptComponent;








