import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';
import {getBoardName} from '../../lib/boards';
import styles from './choose-board-button.css';

const messages = defineMessages({
    title: {
        defaultMessage: 'Choose which board to use',
        description: 'Title of the button that opens the board choice modal',
        id: 'codeHub.chooseBoardButton.title'
    }
});

const ChooseBoardButton = ({intl, onClick, selectedBoard}) => (
    <button
        className={styles.button}
        data-selected={Boolean(selectedBoard)}
        title={intl.formatMessage(messages.title)}
        onClick={onClick}
    >
        <svg
            className={styles.icon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <rect
                x="4"
                y="4"
                width="16"
                height="16"
                rx="2"
            />
            <circle
                cx="9"
                cy="9"
                r="1.25"
                fill="currentColor"
                stroke="none"
            />
            <path d="M13 9h4" />
            <path d="M13 14h4" />
            <path d="M7 14h2" />
        </svg>
        {selectedBoard ? (
            getBoardName(selectedBoard)
        ) : (
            <FormattedMessage
                defaultMessage="Board"
                description="Button that opens the board choice modal"
                id="codeHub.chooseBoardButton.label"
            />
        )}
    </button>
);

ChooseBoardButton.propTypes = {
    intl: intlShape.isRequired,
    onClick: PropTypes.func.isRequired,
    selectedBoard: PropTypes.string
};

export default injectIntl(ChooseBoardButton);
