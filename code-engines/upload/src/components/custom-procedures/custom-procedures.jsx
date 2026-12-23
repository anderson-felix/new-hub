import PropTypes from 'prop-types';
import React from 'react';
import Modal from '../../containers/modal.jsx';
import Box from '../box/box.jsx';
import {defineMessages, injectIntl, intlShape, FormattedMessage} from 'react-intl';

import booleanInputIcon from './icon--boolean-input.svg';
import numberInputIcon from './icon--number-input.svg';
import textInputIcon from './icon--text-input.svg';
import labelIcon from './icon--label.svg';

import styles from './custom-procedures.css';
import uiText from '../../lib/ui-text';

const messages = defineMessages({
    myblockModalTitle: {
        defaultMessage: 'Make a Block',
        description: 'Title for the modal where you create a custom block.',
        id: 'gui.customProcedures.myblockModalTitle'
    }
});

const CustomProcedures = props => (
    <Modal
        className={styles.modalContent}
        contentLabel={props.intl.formatMessage(messages.myblockModalTitle)}
        onRequestClose={props.onCancel}
        id="customProceduresModal"
    >
        <Box
            className={styles.workspace}
            componentRef={props.componentRef}
        />
        <Box className={styles.body}>
            <div className={styles.optionsRow}>
                <div className={styles.optionCard} role="button" tabIndex="0" onClick={props.onAddNumber}>
                    <img className={styles.optionIcon} src={numberInputIcon} draggable={false} />
                    <div className={styles.optionTitle}>{uiText('Adicionar entrada')}</div>
                    <div className={styles.optionDescription}>{uiText('número')}</div>
                </div>
                <div className={styles.optionCard} role="button" tabIndex="0" onClick={props.onAddString}>
                    <img className={styles.optionIcon} src={textInputIcon} draggable={false} />
                    <div className={styles.optionTitle}>{uiText('Adicionar entrada')}</div>
                    <div className={styles.optionDescription}>{uiText('texto')}</div>
                </div>
                <div className={styles.optionCard} role="button" tabIndex="0" onClick={props.onAddBoolean}>
                    <img className={styles.optionIcon} src={booleanInputIcon} draggable={false} />
                    <div className={styles.optionTitle}>{uiText('Adicionar entrada')}</div>
                    <div className={styles.optionDescription}>{uiText('booleana')}</div>
                </div>
                <div className={styles.optionCard} role="button" tabIndex="0" onClick={props.onAddLabel}>
                    <img className={styles.optionIcon} src={labelIcon} draggable={false} />
                    <div className={styles.optionTitle}>{uiText('Adicionar rótulo')}</div>
                    <div className={styles.optionDescription}>&nbsp;</div>
                </div>
            </div>
            <div className={styles.checkboxRow}>
                <input
                    checked={props.warp}
                    type="checkbox"
                    onChange={props.onToggleWarp}
                />
                <div>
                    <FormattedMessage
                        defaultMessage="Run without screen refresh"
                        description="Label for checkbox to run without screen refresh"
                        id="gui.customProcedures.runWithoutScreenRefresh"
                    />
                </div>
            </div>
            <Box className={styles.buttonRow}>
                <button className={styles.cancelButton} onClick={props.onCancel}>
                    <FormattedMessage defaultMessage="Cancel" description="Label for button to cancel custom procedure edits" id="gui.customProcedures.cancel" />
                </button>
                <button className={styles.okButton} onClick={props.onOk}>
                    <svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor">
                      <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425a.247.247 0 0 1 .02-.022Z"/>
                    </svg>
                    <FormattedMessage defaultMessage="OK" description="Label for button to save new custom procedure" id="gui.customProcedures.ok" />
                </button>
            </Box>
        </Box>
    </Modal>
);

CustomProcedures.propTypes = {
    componentRef: PropTypes.func.isRequired,
    intl: intlShape,
    onAddBoolean: PropTypes.func.isRequired,
    onAddLabel: PropTypes.func.isRequired,
    onAddNumber: PropTypes.func.isRequired,
    onAddString: PropTypes.func.isRequired,
    onCancel: PropTypes.func.isRequired,
    onOk: PropTypes.func.isRequired,
    onToggleWarp: PropTypes.func.isRequired,
    warp: PropTypes.bool.isRequired
};

export default injectIntl(CustomProcedures);












