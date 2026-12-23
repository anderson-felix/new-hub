import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';
import bindAll from 'lodash.bindall';
import VM from 'scratch-vm';

import TextCodeEditorComponent from '../components/text-code-editor/text-code-editor.jsx';
import LibraryManagerModal from '../components/library-manager-modal/library-manager-modal.jsx';
import {setManualCode, setLibraryFiles, setSyntaxError} from '../reducers/manual-code';
import {setEsp32Language} from '../reducers/esp32-language';
import {compile, parseCompileError} from '../lib/board-upload/compiler-service';
import {compileEsp32} from '../lib/board-upload/compiler-service-esp32';
import {checkPythonSyntax, formatSyntaxError} from '../lib/board-upload/python-syntax-service';
import {generateBoardCode, hasNoBlocks, padCodeToMinLines} from '../lib/board-code-generator';
import log from '../lib/log';
import uiText from '../lib/ui-text';

// esp32 fala C++ OU MicroPython (usuário escolhe - ver esp32Language/
// handleChangeEsp32Language; C++ é o padrão); qualquer outra placa (ou
// nenhuma escolhida) só fala C++/PiBoard (AVR).
const languageFor = (selectedBoard, esp32Language) => {
    if (selectedBoard === 'esp32') return esp32Language === 'micropython' ? 'micropython' : 'cpp';
    return 'cpp';
};
const codeMirrorLanguageFor = language => (language === 'micropython' ? 'python' : 'cpp');

// Extensão de biblioteca esperada pro modal de bibliotecas (ver
// LibraryManagerModal): C++ (AVR ou ESP32) compila com .zip Arduino,
// MicroPython grava módulos .py soltos direto na placa via Raw REPL.
// Quanto tempo a faixa verde do "Compilar" fica na tela antes de sumir
// sozinha (ver handleCompile).
const COMPILE_SUCCESS_FEEDBACK_MS = 3000;

const LIBRARY_FILE_CONFIG = {
    cpp: {accept: '.zip,application/zip', extension: '.zip'},
    micropython: {accept: '.py,text/x-python', extension: '.py'}
};

// Esqueleto de boas-vindas pra quando o editor abre vazio e não há bloco
// nenhum pra traduzir (ver fillIfEmpty) - o gerador de código em si
// (cpp-generator/micropython-generator) continua devolvendo só
// "void setup(){}\nvoid loop(){}" pro caso vazio, porque ele também é usado
// pra traduzir projetos com blocos de verdade e não deve inventar conteúdo.
// Isto aqui é só a tela em branco do editor manual.
const WELCOME_TEMPLATES = {
    cpp: `void setup() {

}

void loop() {
  
}
`,
    micropython: `
while True:
   
    pass
`
};

class TextCodeEditor extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleChange',
            'handleCopy',
            'handleCompile',
            'handleToggleTheme',
            'handleOpenLibraryModal',
            'handleCloseLibraryModal',
            'handleAddLibraries',
            'handleRemoveLibrary',
            'handleUsePopularLibrary',
            'handleSelectEsp32MicroPython',
            'handleSelectEsp32Cpp'
        ]);
        // editorValue é o que vai pro CodeMirror; só muda na montagem e
        // quando a linguagem troca (ver componentDidUpdate). Repassar
        // this.props.value pra ele a cada tecla faria o UnControlled do
        // react-codemirror2 re-hidratar o documento inteiro (setValue) e
        // jogar o cursor pro fim do texto a cada caractere digitado.
        this.state = {
            // Botão "Compilar": '' (nunca rodou), 'running', 'success' ou
            // 'error' - ver handleCompile. Só testa o código, não mexe na
            // placa nem exige uma conectada.
            compileState: '',
            compileMessage: null,
            copied: false,
            editorValue: props.value,
            theme: 'dark',
            isLibraryModalOpen: false
        };
        // Último texto que SAIU daqui (digitação, biblioteca popular,
        // esqueleto inicial). Serve pra distinguir, em componentDidUpdate, uma
        // mudança nossa de uma que veio de fora - ver lá.
        this.lastLocalValue = props.value;
    }
    componentDidMount () {
        this.fillIfEmpty();
    }
    componentDidUpdate (prevProps) {
        // Duas situações re-hidratam o CodeMirror; digitar normalmente não é
        // nenhuma delas (repassar props.value a cada tecla faria o UnControlled
        // do react-codemirror2 dar setValue no documento inteiro e jogar o
        // cursor pro fim).
        //
        // 1) A placa mudou de verdade, trocando a linguagem (C++/MicroPython):
        //    é outro buffer de código, e se ele estiver vazio o esqueleto
        //    padrão daquela linguagem precisa aparecer (fillIfEmpty).
        if (prevProps.codeLanguage !== this.props.codeLanguage) {
            this.lastLocalValue = this.props.value;
            this.props.onChangeLibraryFiles([]);
            this.props.onSetSyntaxError(null);
            this.setState(
                {
                    editorValue: this.props.value,
                    isLibraryModalOpen: false,
                    compileState: '',
                    compileMessage: null
                },
                () => this.fillIfEmpty()
            );
            return;
        }
        // 2) O código mudou no Redux sem ter saído daqui - na prática, carregar
        //    outro projeto (ver RESTORE_EDITOR_STATE em
        //    reducers/editor-state.js) com o editor já aberto no modo texto.
        //    Sem isto o CodeMirror seguiria mostrando o projeto anterior.
        if (prevProps.value !== this.props.value && this.props.value !== this.lastLocalValue) {
            this.lastLocalValue = this.props.value;
            this.props.onChangeLibraryFiles([]);
            this.props.onSetSyntaxError(null);
            this.setState({
                editorValue: this.props.value,
                isLibraryModalOpen: false,
                compileState: '',
                compileMessage: null
            });
        }
    }
    componentWillUnmount () {
        clearTimeout(this._compileSuccessTimeout);
        clearTimeout(this._copiedTimeout);
    }
    // Se chegou aqui com o editor vazio (primeira vez que troca pra texto
    // sem ter passado pelo modal, ou trocou de placa e a linguagem nova
    // nunca teve código escrito antes), mostra pelo menos o esqueleto padrão
    // daquela linguagem em vez de ficar em branco.
    fillIfEmpty () {
        if (this.state.editorValue) return;
        try {
            // Sem bloco nenhum no alvo, o gerador só devolveria o esqueleto
            // mínimo (void setup(){}/void loop(){}) - usa o template de
            // boas-vindas em vez disso. Com blocos de verdade, mostra a
            // tradução deles pra código (comportamento de sempre).
            const welcomeCode = WELCOME_TEMPLATES[this.props.codeLanguage];
            // A linguagem vai explícita: quem manda aqui é a aba escolhida no
            // editor (C++/MicroPython), não a placa - senão o ESP32 devolveria
            // MicroPython até com o editor em C++.
            const code = padCodeToMinLines((welcomeCode && hasNoBlocks(this.props.vm)) ?
                welcomeCode :
                generateBoardCode(this.props.vm, this.props.selectedBoard, this.props.codeLanguage).code);
            this.lastLocalValue = code;
            this.props.onChangeCode(this.props.codeLanguage, code);
            this.setState({editorValue: code});
        } catch (err) {
            log.error(err);
        }
    }
    handleToggleTheme () {
        this.setState(state => ({theme: state.theme === 'dark' ? 'light' : 'dark'}));
    }
    handleChange (code) {
        // Mesmo motivo pro resultado do "Compilar": ele vale pro texto de
        // antes da edição.
        if (this.state.compileState) this.setState({compileState: '', compileMessage: null});
        this.lastLocalValue = code || '';
        this.props.onChangeCode(this.props.codeLanguage, code || '');
    }
    handleCopy () {
        if (!this.props.value || !navigator.clipboard) return;
        navigator.clipboard.writeText(this.props.value).then(() => {
            this.setState({copied: true});
            clearTimeout(this._copiedTimeout);
            this._copiedTimeout = setTimeout(() => this.setState({copied: false}), 2000);
        }, err => log.error(err));
    }
    // "Compilar" é o Upload sem a placa: roda a mesma validação do começo do
    // upload (compilação de verdade no backend pra C++, checagem de sintaxe
    // pra MicroPython) e para por aí. Serve pra escrever código sem ter a
    // placa na mão - e pra não descobrir um erro de digitação só depois de
    // esperar a gravação.
    async handleCompile () {
        const code = this.props.value;
        if (!code || this.state.compileState === 'running') return;

        clearTimeout(this._compileSuccessTimeout);
        this.props.onSetSyntaxError(null);
        this.setState({compileState: 'running', compileMessage: null});

        const fail = (message, syntaxError) => {
            this.props.onSetSyntaxError(syntaxError || null);
            this.setState({
                compileState: 'error',
                compileMessage: message
            });
        };

        // Só o "deu certo" some sozinho: ele é um alívio momentâneo e a faixa
        // verde não precisa ficar ocupando espaço. A mensagem de ERRO fica até
        // o código mudar - é ela que diz o que consertar.
        const succeed = () => {
            this.setState({compileState: 'success', compileMessage: null});
            clearTimeout(this._compileSuccessTimeout);
            this._compileSuccessTimeout = setTimeout(
                () => this.setState(state => (
                    state.compileState === 'success' ? {compileState: '', compileMessage: null} : null
                )),
                COMPILE_SUCCESS_FEEDBACK_MS
            );
        };

        try {
            if (this.props.codeLanguage === 'micropython') {
                const syntaxResult = await checkPythonSyntax(code);
                if (!syntaxResult.valid) {
                    fail(formatSyntaxError(syntaxResult), syntaxResult);
                    return;
                }
            } else if (this.props.selectedBoard === 'esp32') {
                await compileEsp32(code, this.props.libraryFiles);
            } else {
                await compile(code, this.props.libraryFiles);
            }
            succeed();
        } catch (error) {
            log.error(error);
            const rawMessage = error instanceof Error ? error.message : String(error);
            // Mesmo formato de erro dos dois caminhos de upload C++ (ver
            // upload-sketch.js/upload-esp32-sketch.js): o log bruto vem
            // anexado ao erro, e dele sai a linha pra marcar no editor.
            const parsed = error && error.logs ? parseCompileError(error.logs) : null;
            if (parsed) {
                fail(
                    parsed.errorType === 'LinkError' ?
                        parsed.message :
                        `Linha ${parsed.line}: ${parsed.message}`,
                    parsed
                );
                return;
            }
            fail(rawMessage.startsWith('COMPILATION_ERROR|') ?
                uiText('Erro de compilação. Veja o console do navegador para o log completo.') :
                rawMessage);
        }
    }
    handleOpenLibraryModal () {
        this.setState({isLibraryModalOpen: true});
    }
    handleCloseLibraryModal () {
        this.setState({isLibraryModalOpen: false});
    }
    // Recebe o evento do <input type="file"> direto (em vez de um File[] já
    // extraído): resolve o handler ficar na classe (bindAll) sem precisar de
    // um closure novo a cada render no componente sem estado (ver
    // components/library-manager-modal/library-manager-modal.jsx). Aceita
    // vários arquivos de uma vez (input com `multiple`).
    handleAddLibraries (event) {
        const novos = Array.from(event.target.files || []);
        // Permite escolher o mesmo arquivo de novo depois de remover (senão
        // o navegador não dispara onChange se o path não mudou).
        event.target.value = '';
        if (novos.length === 0) return;
        const atuais = this.props.libraryFiles || [];
        const existentes = new Set(atuais.map(f => `${f.name}:${f.size}`));
        const semDuplicata = novos.filter(f => !existentes.has(`${f.name}:${f.size}`));
        this.props.onChangeLibraryFiles([...atuais, ...semDuplicata]);
    }
    // Vem de um data-index no botão (ver library-manager-modal.jsx) em vez
    // de um closure `() => handleRemoveLibrary(index)` por linha, pelo mesmo
    // motivo de handleAddLibraries acima.
    handleRemoveLibrary (event) {
        const index = Number(event.currentTarget.dataset.index);
        const atuais = this.props.libraryFiles || [];
        this.props.onChangeLibraryFiles(atuais.filter((_, i) => i !== index));
    }
    // Bibliotecas populares (ver lib/popular-libraries.js) já estão
    // instaladas globalmente no backend - "usar" uma delas não anexa
    // arquivo nenhum, só alterna a linha #include certa no topo do código
    // (clicar de novo remove, pra quem mudou de ideia).
    handleUsePopularLibrary (event) {
        const header = event.currentTarget.dataset.header;
        const includeLine = `#include <${header}>`;
        // this.props.value (Redux), não this.state.editorValue: o segundo só
        // é sincronizado na montagem e na troca de linguagem (ver o
        // comentário no constructor) - lido aqui, ficaria desatualizado
        // assim que a pessoa digitasse qualquer coisa, e o setState logo
        // abaixo forçaria o CodeMirror a voltar pra esse texto antigo,
        // apagando tudo que foi digitado depois.
        const code = this.props.value || '';
        // Remove por comparação exata de linha (sem regex) - o nome do
        // header pode ter "." (ex.: "Otto.h"), que é caractere especial de
        // regex e bagunçaria um replace baseado em RegExp.
        const newCode = code.includes(header) ?
            code.split('\n').filter(line => line.trim() !== includeLine).join('\n') :
            `${includeLine}\n${code}`;
        this.lastLocalValue = newCode;
        this.setState({editorValue: newCode});
        this.props.onChangeCode(this.props.codeLanguage, newCode);
    }
    // Duas referências estáveis (bindAll) em vez de uma só recebendo o
    // idioma como argumento: um componente funcional não tem `this` pra
    // bindar contra, então qualquer wrapper criado dentro dele seria uma
    // função nova a cada render (jsx-no-bind) - ver text-code-editor.jsx
    // (componente).
    handleSelectEsp32MicroPython () {
        this.props.onChangeEsp32Language('micropython');
    }
    handleSelectEsp32Cpp () {
        this.props.onChangeEsp32Language('cpp');
    }
    render () {
        const libraryFiles = this.props.libraryFiles || [];
        return (
            <React.Fragment>
                <TextCodeEditorComponent
                    language={this.props.language}
                    value={this.state.editorValue}
                    syntaxError={this.props.syntaxError}
                    copied={this.state.copied}
                    theme={this.state.theme}
                    libraryCount={libraryFiles.length}
                    isEsp32={this.props.selectedBoard === 'esp32'}
                    esp32Language={this.props.esp32Language}
                    compileState={this.state.compileState}
                    compileMessage={this.state.compileMessage}
                    onChange={this.handleChange}
                    onCopy={this.handleCopy}
                    onCompile={this.handleCompile}
                    onToggleTheme={this.handleToggleTheme}
                    onOpenLibraryModal={this.handleOpenLibraryModal}
                    onSelectEsp32MicroPython={this.handleSelectEsp32MicroPython}
                    onSelectEsp32Cpp={this.handleSelectEsp32Cpp}
                />
                {this.state.isLibraryModalOpen && (
                    <LibraryManagerModal
                        accept={LIBRARY_FILE_CONFIG[this.props.codeLanguage].accept}
                        code={this.props.value}
                        fileExtensionLabel={LIBRARY_FILE_CONFIG[this.props.codeLanguage].extension}
                        libraries={libraryFiles}
                        showPopularLibraries={this.props.codeLanguage === 'cpp'}
                        onAdd={this.handleAddLibraries}
                        onRemove={this.handleRemoveLibrary}
                        onRequestClose={this.handleCloseLibraryModal}
                        onUsePopularLibrary={this.handleUsePopularLibrary}
                    />
                )}
            </React.Fragment>
        );
    }
}

TextCodeEditor.propTypes = {
    codeLanguage: PropTypes.string,
    esp32Language: PropTypes.oneOf(['micropython', 'cpp']),
    language: PropTypes.string,
    libraryFiles: PropTypes.arrayOf(PropTypes.instanceOf(File)),
    onChangeCode: PropTypes.func,
    onChangeEsp32Language: PropTypes.func,
    onChangeLibraryFiles: PropTypes.func,
    onSetSyntaxError: PropTypes.func,
    selectedBoard: PropTypes.string,
    syntaxError: PropTypes.shape({
        column: PropTypes.number,
        errorType: PropTypes.string,
        line: PropTypes.number,
        lineText: PropTypes.string,
        message: PropTypes.string
    }),
    value: PropTypes.string,
    vm: PropTypes.instanceOf(VM).isRequired
};

const mapStateToProps = state => {
    const esp32Language = state.scratchGui.esp32Language;
    const codeLanguage = languageFor(state.scratchGui.selectedBoard, esp32Language);
    return {
        codeLanguage,
        esp32Language,
        language: codeMirrorLanguageFor(codeLanguage),
        libraryFiles: state.scratchGui.manualCode.libraryFiles,
        syntaxError: state.scratchGui.manualCode.syntaxError,
        value: state.scratchGui.manualCode[codeLanguage],
        selectedBoard: state.scratchGui.selectedBoard,
        vm: state.scratchGui.vm
    };
};

const mapDispatchToProps = dispatch => ({
    onChangeCode: (language, code) => dispatch(setManualCode(language, code)),
    onChangeEsp32Language: language => dispatch(setEsp32Language(language)),
    onChangeLibraryFiles: files => dispatch(setLibraryFiles(files)),
    onSetSyntaxError: syntaxError => dispatch(setSyntaxError(syntaxError))
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(TextCodeEditor);
