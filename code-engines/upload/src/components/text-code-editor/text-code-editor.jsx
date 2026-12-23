import {UnControlled as CodeMirror} from 'react-codemirror2';
// Import separado da classe core (não só do wrapper React): o addon de lint
// customizado precisa de CM.Pos pra dizer em que linha/coluna cada erro fica.
import CM from 'codemirror';
import {defineMessages, FormattedMessage, injectIntl, intlShape} from 'react-intl';
import PropTypes from 'prop-types';
import React from 'react';
import 'codemirror/lib/codemirror.css';
import 'codemirror/theme/dracula.css';
import 'codemirror/mode/clike/clike';
import 'codemirror/mode/python/python';
// Assistência de sintaxe: fecha "(", "[", "{" e aspas automaticamente, e
// destaca o par correspondente ao posicionar o cursor perto de um deles.
import 'codemirror/addon/edit/closebrackets';
import 'codemirror/addon/edit/matchbrackets';
// Sublinha erro de sintaxe (delimitador/string não fechada) no gutter e no
// texto, igual um "Problems" do VS Code — ver lib/syntax-check.js pro
// porquê disso ser uma checagem heurística local, não um compilador real.
import 'codemirror/addon/lint/lint';
import 'codemirror/addon/lint/lint.css';
import {checkSyntax} from '../../lib/syntax-check';
import styles from './text-code-editor.css';
import uiText from '../../lib/ui-text';

// CodeMirror 5 (não o pacote "codemirror" atual, que já é a reescrita CM6 em
// ESM) — CM5 é CommonJS/UMD clássico, sem os problemas de bundling que o
// Monaco Editor deu neste projeto (ESM aninhado que o babel-loader não cobria).

const messages = defineMessages({
    toggleTheme: {
        defaultMessage: 'Switch between light and dark theme',
        description: 'Title of the button that toggles the code editor theme',
        id: 'codeHub.textCodeEditor.toggleTheme'
    }
});

const SunIcon = () => (
    <svg
        className={styles.themeIcon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <circle
            cx="12"
            cy="12"
            r="4"
        />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
);

const LibraryIcon = () => (
    <svg
        className={styles.libraryIcon}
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

const MoonIcon = () => (
    <svg
        className={styles.themeIcon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
    </svg>
);

// Linter síncrono do addon de lint: `options` é tudo que eu passar em
// `lint: {...}` além de getAnnotations/async/delay/etc (que são reservados),
// então `lint: {language, syntaxError}` chega aqui como
// `options.language`/`options.syntaxError`. `cm` é a instância do editor -
// usada só pra saber o tamanho da linha do erro vindo do backend, pra não
// desenhar o sublinhado além do fim dela.
//
// Combina duas fontes: a heurística local (instantânea, delimitador/string
// não fechada - ver lib/syntax-check.js) e, quando existe, o último erro
// real do Upload mais recente - sintaxe Python via
// lib/board-upload/python-syntax-service.js, ou erro de compilação C++
// parseado do log do arduino-cli via
// lib/board-upload/compiler-service.js#parseCompileError. Esse segundo não
// é recalculado a cada tecla (só roda no momento do Upload); ele só
// aparece/desaparece quando o container troca a prop `syntaxError` (novo
// Upload falhou, ou o código mudou e ela foi limpa).
const getSyntaxAnnotations = (text, options, cm) => {
    const annotations = checkSyntax(text, options.language).map(problem => ({
        from: CM.Pos(problem.line, problem.ch),
        to: CM.Pos(problem.line, problem.ch + 1),
        message: problem.message,
        severity: 'error'
    }));

    const backendError = options.syntaxError;
    if (backendError && typeof backendError.line === 'number') {
        const lineIndex = Math.max(0, backendError.line - 1);
        const lineLength = ((cm && cm.getLine(lineIndex)) || '').length;
        const fromCh = Math.min(Math.max(0, (backendError.column || 1) - 1), lineLength);
        annotations.push({
            from: CM.Pos(lineIndex, fromCh),
            to: CM.Pos(lineIndex, Math.max(lineLength, fromCh + 1)),
            message: `${backendError.errorType || 'SyntaxError'}: ${backendError.message || uiText('Erro de sintaxe.')}`,
            severity: 'error'
        });
    }

    return annotations;
};

const TextCodeEditor = ({
    intl, language, value, syntaxError, copied, theme, libraryCount, isEsp32, esp32Language,
    compileState, compileMessage,
    onChange, onCopy, onCompile, onToggleTheme, onOpenLibraryModal,
    onSelectEsp32MicroPython, onSelectEsp32Cpp
}) => (
    <div className={styles.wrapper}>
        <div className={styles.header}>
            <div className={styles.environment}>
                {/* ESP32 fala os dois idiomas - C++ (compila via /compileEsp32
                    e grava com esptool-js, e é o padrão por ser o primeiro) ou
                    MicroPython (interpretado) - outras placas (AVR/PiBoard) só
                    falam C++, sem escolha. */}
                {isEsp32 && (
                    <div className={styles.esp32LanguageToggle}>
                        <button
                            className={styles.esp32LanguageButton}
                            data-active={esp32Language !== 'micropython'}
                            onClick={onSelectEsp32Cpp}
                        >
                            <FormattedMessage
                                defaultMessage="C++"
                                description="Button that switches the ESP32 text editor to C++/Arduino"
                                id="codeHub.textCodeEditor.esp32Cpp"
                            />
                        </button>
                        <button
                            className={styles.esp32LanguageButton}
                            data-active={esp32Language === 'micropython'}
                            onClick={onSelectEsp32MicroPython}
                        >
                            <FormattedMessage
                                defaultMessage="Python"
                                description="Button that switches the ESP32 text editor to MicroPython"
                                id="codeHub.textCodeEditor.esp32MicroPython"
                            />
                        </button>
                    </div>
                )}
            </div>
            <div className={styles.actions}>
                {/* Bibliotecas: .zip Arduino em C++ (AVR via /compilePiboard,
                    ESP32 via /compileEsp32) ou módulos .py soltos em
                    MicroPython (gravados na placa junto do main.py via Raw
                    REPL - ver raw-repl.js/upload-micropython.js). */}
                <button
                    className={styles.librariesButton}
                    onClick={onOpenLibraryModal}
                >
                    <LibraryIcon />
                    <FormattedMessage
                        defaultMessage="Libraries"
                        description="Button that opens the modal listing/managing attached libraries (.zip or .py)"
                        id="codeHub.textCodeEditor.libraries"
                    />
                    {libraryCount > 0 && (
                        <span className={styles.librariesBadge}>{libraryCount}</span>
                    )}
                </button>
                <button
                    className={styles.themeButton}
                    title={intl.formatMessage(messages.toggleTheme)}
                    onClick={onToggleTheme}
                >
                    {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                </button>
                <button
                    className={styles.copyButton}
                    data-copied={copied}
                    disabled={!value}
                    onClick={onCopy}
                >
                    {copied ? (
                        <FormattedMessage
                            defaultMessage="Copied!"
                            description="Feedback shown briefly after copying the code"
                            id="codeHub.textCodeEditor.copied"
                        />
                    ) : (
                        <FormattedMessage
                            defaultMessage="Copy"
                            description="Button to copy the code to the clipboard"
                            id="codeHub.textCodeEditor.copy"
                        />
                    )}
                </button>
                {/* Compilar sem gravar: descobre erro de código sem precisar
                    da placa na mão (em MicroPython, que é interpretado, o
                    equivalente é a checagem de sintaxe - ver
                    containers/text-code-editor.jsx#handleCompile). */}
                <button
                    className={styles.compileButton}
                    disabled={!value || compileState === 'running'}
                    onClick={onCompile}
                >
                    {compileState === 'running' ? (
                        <FormattedMessage
                            defaultMessage="Checking..."
                            description="Label of the compile button while it runs"
                            id="codeHub.textCodeEditor.compiling"
                        />
                    ) : (
                        <FormattedMessage
                            defaultMessage="Compile"
                            description="Button that compiles/validates the code without flashing the board"
                            id="codeHub.textCodeEditor.compile"
                        />
                    )}
                </button>
            </div>
        </div>
        {/* Resultado do "Compilar". O erro também marca a linha no editor
            (ver getSyntaxAnnotations); aqui fica a mensagem por extenso. */}
        {(compileState === 'success' || compileState === 'error') && (
            <div
                className={styles.compileStatus}
                data-kind={compileState}
            >
                {compileState === 'success' ? (
                    <FormattedMessage
                        defaultMessage="No errors found."
                        description="Message shown when the code compiles/validates with no errors"
                        id="codeHub.textCodeEditor.compileSuccess"
                    />
                ) : compileMessage}
            </div>
        )}
        <div
            className={styles.editorArea}
            data-theme={theme}
        >
            <CodeMirror
                value={value}
                options={{
                    mode: language === 'python' ? 'python' : 'text/x-c++src',
                    theme: theme === 'dark' ? 'dracula' : 'default',
                    lineNumbers: true,
                    indentUnit: 4,
                    matchBrackets: true,
                    autoCloseBrackets: true,
                    gutters: ['CodeMirror-linenumbers', 'CodeMirror-lint-markers'],
                    lint: {
                        getAnnotations: getSyntaxAnnotations,
                        language: language,
                        syntaxError: syntaxError,
                        delay: 400,
                        // Por padrão o addon só desenha uma sublinha
                        // ondulada sob o trecho exato do erro (às vezes 1
                        // caractere só - fácil de não notar). highlightLines
                        // soma um fundo avermelhado na LINHA inteira, que é
                        // o que de fato salta aos olhos.
                        highlightLines: true
                    }
                }}
                onChange={(editor, data, code) => onChange(code)}
            />
        </div>
    </div>
);

TextCodeEditor.propTypes = {
    compileMessage: PropTypes.string,
    compileState: PropTypes.oneOf(['', 'running', 'success', 'error']),
    copied: PropTypes.bool,
    esp32Language: PropTypes.oneOf(['micropython', 'cpp']),
    intl: intlShape.isRequired,
    isEsp32: PropTypes.bool,
    language: PropTypes.string,
    libraryCount: PropTypes.number,
    onChange: PropTypes.func,
    onCompile: PropTypes.func,
    onCopy: PropTypes.func,
    onOpenLibraryModal: PropTypes.func,
    onSelectEsp32Cpp: PropTypes.func,
    onSelectEsp32MicroPython: PropTypes.func,
    onToggleTheme: PropTypes.func,
    syntaxError: PropTypes.shape({
        column: PropTypes.number,
        errorType: PropTypes.string,
        line: PropTypes.number,
        lineText: PropTypes.string,
        message: PropTypes.string
    }),
    theme: PropTypes.oneOf(['dark', 'light']),
    value: PropTypes.string
};

export default injectIntl(TextCodeEditor);
