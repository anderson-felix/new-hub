import {defineMessages, FormattedMessage, intlShape, injectIntl} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';
import Box from '../box/box.jsx';
import Modal from '../../containers/modal.jsx';
import styles from './confirm-text-mode-modal.css';

const messages = defineMessages({
    title: {
        defaultMessage: 'Switch to text mode?',
        description: 'Title of the confirmation modal before switching to the text editor',
        id: 'codeHub.confirmTextModeModal.title'
    }
});

const ConfirmTextModeModal = ({intl, onCancel, onConfirm}) => (
    <Modal
        className={styles.modalContent}
        onRequestClose={onCancel}
        contentLabel={intl.formatMessage(messages.title)}
        id="confirmTextModeModal"
    >
        <Box className={styles.body}>
            <p className={styles.warning}>
                <FormattedMessage
                    // eslint-disable-next-line max-len
                    defaultMessage="This will delete all the blocks in this project and let you write code by hand instead. This cannot be undone."
                    description="Warning shown before switching from blocks to the text editor"
                    id="codeHub.confirmTextModeModal.warning"
                />
            </p>
            <div className={styles.buttonRow}>
                <button
                    className={styles.cancelButton}
                    onClick={onCancel}
                >
                    <FormattedMessage
                        defaultMessage="Cancel"
                        description="Button that cancels switching to text mode"
                        id="codeHub.confirmTextModeModal.cancel"
                    />
                </button>
                <button
                    className={styles.confirmButton}
                    onClick={onConfirm}
                >
                    <FormattedMessage
                        defaultMessage="Delete blocks and continue"
                        description="Button that confirms switching to text mode"
                        id="codeHub.confirmTextModeModal.confirm"
                    />
                </button>
            </div>
        </Box>
    </Modal>
);

ConfirmTextModeModal.propTypes = {
    intl: intlShape.isRequired,
    onCancel: PropTypes.func,
    onConfirm: PropTypes.func
};

export default injectIntl(ConfirmTextModeModal);
