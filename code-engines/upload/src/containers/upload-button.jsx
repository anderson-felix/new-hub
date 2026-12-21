import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';
import bindAll from 'lodash.bindall';
import VM from 'scratch-vm';

import UploadButtonComponent from '../components/upload-button/upload-button.jsx';
import UploadAnimation from '../components/upload-animation/upload-animation.jsx';
import {openConnectBoardModal} from '../reducers/modals';
import {setSyntaxError} from '../reducers/manual-code';
import {generateBoardCode} from '../lib/board-code-generator';
import {uploadSketch} from '../lib/board-upload/upload-sketch';
import {uploadMicroPythonScript} from '../lib/board-upload/upload-micropython';
import {uploadEsp32Sketch} from '../lib/board-upload/upload-esp32-sketch';
import {setBoardBusy} from '../lib/board-busy';
import {getNativeUpload} from '../lib/hub-actions';
import log from '../lib/log';

const textLanguageFor = (selectedBoard, esp32Language) => {
    if (selectedBoard === 'esp32') return esp32Language === 'micropython' ? 'micropython' : 'cpp';
    return 'cpp';
};

class UploadButton extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleClick',
            'handleDismissUpload'
        ]);
        this.state = {
            uploadPhase: '',
            uploadError: null,
            uploadProgress: null,
            activeLanguage: 'cpp'
        };
    }
    handleClick () {
        if (this.state.uploadPhase) return;
        if (!this.props.selectedBoard) {
            this.props.onOpenChooseBoard();
            return;
        }
        let code = '';
        let language = 'cpp';
        let libraryFiles = [];

        if (this.props.editorMode === 'text') {
            language = textLanguageFor(this.props.selectedBoard, this.props.esp32Language);
            code = this.props.manualCode[language] || '';
            libraryFiles = this.props.libraryFiles || [];
            if (!code) return;
            this.props.onSetSyntaxError(null);
        } else {
            try {
                const generated = generateBoardCode(this.props.vm, this.props.selectedBoard);
                code = generated.code;
                language = generated.language;
            } catch (err) {
                log.error(err);
                this.setState({
                    uploadPhase: 'failure',
                    uploadError: err.message || String(err),
                    uploadProgress: null
                });
                return;
            }
            if (!code) return;
        }

        this.setState({uploadProgress: null, activeLanguage: language});
        const callbacks = {
            onPhaseChange: uploadPhase => this.setState({uploadPhase}),
            onError: uploadError => this.setState({uploadError}),
            onProgress: uploadProgress => this.setState({uploadProgress}),
            onSyntaxError: syntaxError => {
                if (this.props.editorMode === 'text') {
                    this.props.onSetSyntaxError(syntaxError);
                }
            }
        };

        const nativeUpload = getNativeUpload();
        if (nativeUpload) {
            this.setState({uploadPhase: 'compiling', uploadError: null});
            nativeUpload(this.props.selectedBoard, code, libraryFiles, () => {
                if (this.mounted) this.setState({uploadPhase: 'flying'});
            }).then(() => {
                if (this.mounted) this.setState({uploadPhase: 'success'});
            }).catch(error => {
                if (this.mounted) this.setState({uploadPhase: 'failure', uploadError: error.message});
            });
        } else if (language === 'micropython') {
            uploadMicroPythonScript(code, callbacks, libraryFiles);
        } else if (this.props.selectedBoard === 'esp32') {
            uploadEsp32Sketch(code, callbacks, libraryFiles);
        } else {
            uploadSketch(
                code,
                {...callbacks, onTimeout: () => log.warn('[Upload] timeout')},
                libraryFiles
            );
        }
    }
    componentDidMount () {
        this.mounted = true;
    }
    componentDidUpdate (prevProps, prevState) {
        const wasUploading = Boolean(prevState.uploadPhase);
        const isUploading = Boolean(this.state.uploadPhase);
        if (wasUploading !== isUploading) {
            setBoardBusy(isUploading);
        }
    }
    componentWillUnmount () {
        this.mounted = false;
        if (this.state.uploadPhase) setBoardBusy(false);
    }
    handleDismissUpload () {
        this.setState({uploadPhase: '', uploadError: null, uploadProgress: null});
    }
    render () {
        return (
            <React.Fragment>
                <UploadButtonComponent
                    onClick={this.handleClick}
                />
                <UploadAnimation
                    isVisible={Boolean(this.state.uploadPhase)}
                    phase={this.state.uploadPhase}
                    progress={this.state.uploadProgress}
                    isEsp32Cpp={this.props.selectedBoard === 'esp32' && this.state.activeLanguage === 'cpp'}
                    errorMessage={this.state.uploadError}
                    onDismiss={this.handleDismissUpload}
                />
            </React.Fragment>
        );
    }
}

UploadButton.propTypes = {
    editorMode: PropTypes.oneOf(['block', 'text']),
    esp32Language: PropTypes.oneOf(['micropython', 'cpp']),
    libraryFiles: PropTypes.arrayOf(PropTypes.instanceOf(File)),
    manualCode: PropTypes.shape({
        cpp: PropTypes.string,
        micropython: PropTypes.string
    }),
    onOpenChooseBoard: PropTypes.func,
    onSetSyntaxError: PropTypes.func,
    selectedBoard: PropTypes.string,
    vm: PropTypes.instanceOf(VM).isRequired
};

const mapStateToProps = state => ({
    editorMode: state.scratchGui.editorMode,
    esp32Language: state.scratchGui.esp32Language,
    libraryFiles: state.scratchGui.manualCode.libraryFiles,
    manualCode: state.scratchGui.manualCode,
    selectedBoard: state.scratchGui.selectedBoard,
    vm: state.scratchGui.vm
});

const mapDispatchToProps = dispatch => ({
    onOpenChooseBoard: () => dispatch(openConnectBoardModal()),
    onSetSyntaxError: syntaxError => dispatch(setSyntaxError(syntaxError))
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(UploadButton);
