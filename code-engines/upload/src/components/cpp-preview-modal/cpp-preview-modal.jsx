import {defineMessages, FormattedMessage, intlShape, injectIntl} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';
import styles from './cpp-preview-modal.css';

const messages = defineMessages({
    title: {
        defaultMessage: 'Code',
        description: 'Title of the C++ code preview panel',
        id: 'codeHub.cppPreviewModal.title'
    }
});

/*
 * Realce de sintaxe simples por regex, na mesma linha do CodePreview.tsx do
 * hub-web: cada categoria (diretiva, string, comentário, palavra-chave, função
 * da API) ganha uma cor. Duas variantes porque o preview mostra C++ (PiBoard,
 * Uno, Nano) ou MicroPython (ESP32) conforme a placa — ver
 * lib/board-code-generator.js.
 *
 * UMA PASSADA SÓ, e não um `.replace()` encadeado por categoria.
 *
 * Encadear parecia mais simples até o código ter `#define`: a primeira regra
 * inseria `<span style="color:#c084fc">`, e a regra seguinte, a de strings,
 * casava com o `"color:#c084fc"` DA PRÓPRIA MARCAÇÃO - quebrando a tag no
 * meio e vazando `"color:#c084fc">` como texto na tela. Percorrendo a linha
 * uma vez só, cada trecho é consumido por uma regra e o que já virou
 * marcação nunca é reexaminado.
 */
const COLORS = {
    comment: '#6b7280',
    directive: '#c084fc',
    string: '#fbbf24',
    keyword: '#60a5fa',
    api: '#34d399'
};

// A ORDEM É A PRIORIDADE: comentário primeiro (pra palavra-chave dentro de
// comentário não acender), depois diretiva, string, e só então as palavras.
/* eslint-disable max-len */
const CPP_RULES = [
    ['comment', /\/\/.*/],
    ['directive', /^\s*#\w+/],
    ['string', /"[^"]*"/],
    ['keyword', /\b(?:void|int|float|bool|long|String|if|else|for|while|return|include|define|const|unsigned|char|byte|double|short|static|extern|volatile|switch|case|break|continue|default|typedef|struct|enum|class|private|public|protected|virtual|true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP)\b/],
    ['api', /\b(?:setup|loop|pinMode|digitalWrite|digitalRead|analogWrite|analogRead|delay|delayMicroseconds|millis|micros|Serial|Wire|SPI|begin|end|println|print|read|write|available|parseInt|parseFloat|attachInterrupt|detachInterrupt|map|constrain|min|max|abs|pow|sqrt|sin|cos|tan|random|randomSeed)\b/]
];

const PYTHON_RULES = [
    ['comment', /#.*/],
    ['string', /"[^"]*"|'[^']*'/],
    ['keyword', /\b(?:def|if|elif|else|for|in|while|return|import|from|True|False|None|and|or|not|class|break|continue|pass)\b/],
    ['api', /\b(?:Pin|PWM|ADC|time|sleep_ms|sleep_us|ticks_us|ticks_diff|value|duty|read|print|append|insert|pop|clear|index|join|len|str|int|range)\b/]
];
/* eslint-enable max-len */

const escapeHtml = text => text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/**
 * Monta um realçador a partir das regras, juntando-as num regex só.
 * @param {Array} rules - pares `[categoria, regex]`, em ordem de prioridade.
 * @returns {function} recebe uma linha crua e devolve o HTML dela.
 */
const makeHighlighter = function (rules) {
    const pattern = new RegExp(rules.map(([, regex]) => `(${regex.source})`).join('|'), 'g');
    return line => {
        let result = '';
        let lastIndex = 0;
        let match;
        // `exec` em laço (em vez de replace) pra saber QUAL regra casou: o
        // índice do grupo preenchido é a posição da regra na lista.
        while ((match = pattern.exec(line)) !== null) {
            // Regra que casa com string vazia travaria o laço pra sempre.
            if (match[0] === '') {
                pattern.lastIndex++;
                continue;
            }
            // Laço simples em vez de findIndex com closure: a função de
            // callback dentro do while fecharia sobre `match`, que muda a
            // cada volta (no-loop-func).
            let ruleIndex = 0;
            for (let i = 0; i < rules.length; i++) {
                if (typeof match[i + 1] === 'string') {
                    ruleIndex = i;
                    break;
                }
            }
            result += escapeHtml(line.slice(lastIndex, match.index));
            result += `<span style="color:${COLORS[rules[ruleIndex][0]]}">${escapeHtml(match[0])}</span>`;
            lastIndex = match.index + match[0].length;
        }
        return result + escapeHtml(line.slice(lastIndex));
    };
};

const highlightCppLine = makeHighlighter(CPP_RULES);
const highlightPythonLine = makeHighlighter(PYTHON_RULES);

const CopyIcon = () => (
    <svg
        className={styles.icon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
    >
        <rect
            x="9"
            y="9"
            width="13"
            height="13"
            rx="2"
        />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
);

const CheckIcon = () => (
    <svg
        className={styles.icon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
    >
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

const CloseIcon = () => (
    <svg
        className={styles.icon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
    >
        <line
            x1="18"
            y1="6"
            x2="6"
            y2="18"
        />
        <line
            x1="6"
            y1="6"
            x2="18"
            y2="18"
        />
    </svg>
);

const LANGUAGE_LABELS = {
    cpp: 'C++',
    // "Python" na tela: MicroPython é o nome do interpretador, mas quem
    // está aprendendo reconhece a linguagem.
    micropython: 'Python'
};

const CppPreviewModal = ({
    isOpen, code, language, error, needsBoard, copied, intl, onClose, onCopy, onChooseBoard
}) => (
    <div
        className={styles.panel}
        data-open={isOpen}
    >
        <div className={styles.header}>
            <div className={styles.headerLeft}>
                <span className={styles.statusDot}>{'●'}</span>
                <h6 className={styles.title}>{intl.formatMessage(messages.title)}</h6>
                {!needsBoard && (
                    <span className={styles.languageBadge}>{LANGUAGE_LABELS[language] || LANGUAGE_LABELS.cpp}</span>
                )}
            </div>
            <div className={styles.headerActions}>
                <button
                    className={styles.copyButton}
                    data-copied={copied}
                    disabled={!code}
                    onClick={onCopy}
                >
                    {copied ? <CheckIcon /> : <CopyIcon />}
                    {copied ? (
                        <FormattedMessage
                            defaultMessage="Copied!"
                            description="Feedback shown briefly after copying the generated code"
                            id="codeHub.cppPreviewModal.copied"
                        />
                    ) : (
                        <FormattedMessage
                            defaultMessage="Copy"
                            description="Button to copy the generated C++ code to the clipboard"
                            id="codeHub.cppPreviewModal.copy"
                        />
                    )}
                </button>
                <button
                    className={styles.closeButton}
                    onClick={onClose}
                >
                    <CloseIcon />
                </button>
            </div>
        </div>
        <div className={styles.codeArea}>
            {needsBoard ? (
                <div className={styles.needsBoardMessage}>
                    <FormattedMessage
                        defaultMessage="Select a board first"
                        description="Shown in the code preview when no board has been chosen yet"
                        id="codeHub.cppPreviewModal.needsBoard"
                    />
                    <button
                        className={styles.needsBoardButton}
                        onClick={onChooseBoard}
                    >
                        <FormattedMessage
                            defaultMessage="Choose board"
                            description="Button that opens the board choice modal from the code preview"
                            id="codeHub.cppPreviewModal.chooseBoard"
                        />
                    </button>
                </div>
            ) : error ? (
                <span className={styles.errorMessage}>{error}</span>
            ) : code ? (
                // O HTML injetado vem só do highlight* acima, aplicado sobre o
                // código gerado por nós mesmos (cpp-generator/micropython-generator),
                // nunca sobre texto de terceiros sem escapar '<'/'>' antes.
                code.split('\n').map((line, i) => (
                    <div
                        // eslint-disable-next-line react/no-array-index-key
                        key={i}
                        // eslint-disable-next-line react/no-danger
                        dangerouslySetInnerHTML={{
                            __html: (language === 'micropython' ?
                                highlightPythonLine(line) :
                                highlightCppLine(line)) || '&nbsp;'
                        }}
                    />
                ))
            ) : (
                <span className={styles.emptyMessage}>
                    <FormattedMessage
                        defaultMessage="// No blocks connected yet"
                        description="Placeholder shown when there is no code to preview"
                        id="codeHub.cppPreviewModal.empty"
                    />
                </span>
            )}
        </div>
    </div>
);

CppPreviewModal.propTypes = {
    code: PropTypes.string,
    copied: PropTypes.bool,
    error: PropTypes.string,
    intl: intlShape.isRequired,
    isOpen: PropTypes.bool,
    language: PropTypes.string,
    needsBoard: PropTypes.bool,
    onChooseBoard: PropTypes.func,
    onClose: PropTypes.func,
    onCopy: PropTypes.func
};

export default injectIntl(CppPreviewModal);
