import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';
import bindAll from 'lodash.bindall';
import VM from 'scratch-vm';

import CppPreviewModalComponent from '../components/cpp-preview-modal/cpp-preview-modal.jsx';
import {closeCppPreviewModal, openConnectBoardModal} from '../reducers/modals';
import log from '../lib/log';
import {generateBoardCode} from '../lib/board-code-generator';

const COPIED_FEEDBACK_MS = 2000;

class CppPreviewModal extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handleClose',
            'handleCopy',
            'handleProjectChanged'
        ]);
        this.state = {
            code: '',
            language: 'cpp',
            error: null,
            copied: false,
            needsBoard: false
        };
    }
    componentDidMount () {
        // Blocos vivem no scratch-vm, não em props/state do React. 'PROJECT_CHANGED'
        // é emitido pela engine (engine/blocks.js) a cada criação/edição/remoção de
        // bloco, então é isso que usamos para saber que o preview ficou desatualizado
        // (é o mesmo evento que vm-listener-hoc.jsx usa para marcar o projeto como sujo).
        this.props.vm.addListener('PROJECT_CHANGED', this.handleProjectChanged);
    }
    componentDidUpdate (prevProps) {
        const openedNow = this.props.isOpen && !prevProps.isOpen;
        const boardChanged = this.props.selectedBoard !== prevProps.selectedBoard;
        if (this.props.isOpen && (openedNow || boardChanged)) {
            this.regenerate();
        }
    }
    componentWillUnmount () {
        this.props.vm.removeListener('PROJECT_CHANGED', this.handleProjectChanged);
        clearTimeout(this._copiedTimeout);
    }
    handleProjectChanged () {
        if (this.props.isOpen) this.regenerate();
    }
    regenerate () {
        if (!this.props.selectedBoard) {
            this.setState({code: '', error: null, needsBoard: true});
            return;
        }
        try {
            const {code, language} = generateBoardCode(this.props.vm, this.props.selectedBoard);
            this.setState({code, language, error: null, needsBoard: false});
        } catch (err) {
            log.error(err);
            this.setState({code: '', error: err.message || String(err), needsBoard: false});
        }
    }
    handleClose () {
        this.props.onClose();
    }
    handleCopy () {
        if (!this.state.code || !navigator.clipboard) return;
        navigator.clipboard.writeText(this.state.code).then(() => {
            this.setState({copied: true});
            clearTimeout(this._copiedTimeout);
            this._copiedTimeout = setTimeout(() => this.setState({copied: false}), COPIED_FEEDBACK_MS);
        }, err => log.error(err));
    }
    render () {
        return (
            <CppPreviewModalComponent
                isOpen={this.props.isOpen}
                code={this.state.code}
                language={this.state.language}
                error={this.state.error}
                needsBoard={this.state.needsBoard}
                copied={this.state.copied}
                onClose={this.handleClose}
                onCopy={this.handleCopy}
                onChooseBoard={this.props.onChooseBoard}
            />
        );
    }
}

CppPreviewModal.propTypes = {
    isOpen: PropTypes.bool,
    onChooseBoard: PropTypes.func,
    onClose: PropTypes.func,
    selectedBoard: PropTypes.string,
    vm: PropTypes.instanceOf(VM).isRequired
};

const mapStateToProps = state => ({
    isOpen: state.scratchGui.modals.cppPreviewModal,
    selectedBoard: state.scratchGui.selectedBoard,
    vm: state.scratchGui.vm
});

const mapDispatchToProps = dispatch => ({
    onClose: () => dispatch(closeCppPreviewModal()),
    onChooseBoard: () => dispatch(openConnectBoardModal())
});

export default connect(
    mapStateToProps,
    mapDispatchToProps
)(CppPreviewModal);
