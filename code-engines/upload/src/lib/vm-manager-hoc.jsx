import bindAll from 'lodash.bindall';
import PropTypes from 'prop-types';
import React from 'react';
import {connect} from 'react-redux';

import formatMessage from 'format-message';
import VM from 'scratch-vm';
import AudioEngine from 'scratch-audio';

import {setProjectUnchanged} from '../reducers/project-changed';
import {
    LoadingStates,
    getIsLoadingWithId,
    onLoadedProject,
    projectError
} from '../reducers/project-state';
import {restoreEditorState} from '../reducers/editor-state';
import {readEditorStateFromProject} from './editor-state-persistence';
import log from './log';
import {UPLOAD_MODE_EXTENSION_IDS} from './upload-mode-extension';
import {setActiveBoardId} from './upload-mode-extension/active-board';

/**
 * List of fonts that could be used by security prompts.
 */
const SECURITY_CRITICAL_FONTS = [
    'Helvetica Neue',
    'Helvetica',
    'Arial'
];

/*
 * Higher Order Component to manage events emitted by the VM
 * @param {React.Component} WrappedComponent component to manage VM events for
 * @returns {React.Component} connected component with vm events bound to redux
 */
const vmManagerHOC = function (WrappedComponent) {
    class VMManager extends React.Component {
        constructor (props) {
            super(props);
            bindAll(this, [
                'loadProject'
            ]);
        }
        componentDidMount () {
            if (!this.props.vm.initialized) {
                window.vm = this.props.vm;
                try {
                    this.audioEngine = new AudioEngine();
                    this.props.vm.attachAudioEngine(this.audioEngine);
                } catch (e) {
                    log.error('could not create scratch-audio', e);
                }
                for (const font of SECURITY_CRITICAL_FONTS) {
                    this.props.vm.runtime.fontManager.restrictFont(font);
                }
                this.props.vm.initialized = true;
                // vm.setLocale() ignores the default locale of format-message, which is "en", so the
                // messages whose default text is in Portuguese would never be translated to English.
                formatMessage.setup({
                    locale: this.props.locale,
                    translations: {[this.props.locale]: {...this.props.messages}}
                });
                this.props.vm.setLocale(this.props.locale, this.props.messages);

                // Upload Mode: auto-load das 9 extensões de hardware.
                // Feito DEPOIS de setLocale() para que formatMessage já esteja
                // resolvido quando getInfo() for chamado.
                //
                // A placa ativa vai ANTES do load: é ela que decide os pinos
                // dos menus e quais blocos aparecem na paleta (ver
                // upload-mode-extension/active-board.js), e getInfo() roda
                // dentro do loadExtensionIdSync.
                setActiveBoardId(this.props.selectedBoard);
                for (const id of UPLOAD_MODE_EXTENSION_IDS) {
                    this.props.vm.extensionManager.loadExtensionIdSync(id);
                }
            }
            if (!this.props.isPlayerOnly && !this.props.isStarted) {
                this.props.vm.start();
            }
        }
        componentDidUpdate (prevProps) {
            // Trocou de placa: os menus de pino e os blocos de hardware mudam
            // junto. refreshBlocks() faz a VM chamar getInfo() de novo e
            // reemitir a paleta (BLOCKSINFO_UPDATE, ouvido em
            // containers/blocks.jsx) - nada é desregistrado, então os blocos
            // já montados no projeto continuam valendo.
            if (prevProps.selectedBoard !== this.props.selectedBoard) {
                setActiveBoardId(this.props.selectedBoard);
                this.props.vm.extensionManager.refreshBlocks().catch(e => log.error(e));
            }
            // if project is in loading state, AND fonts are loaded,
            // and they weren't both that way until now... load project!
            if (this.props.isLoadingWithId && this.props.fontsLoaded &&
                (!prevProps.isLoadingWithId || !prevProps.fontsLoaded)) {
                this.loadProject();
            }
            // Start the VM if entering editor mode with an unstarted vm
            if (!this.props.isPlayerOnly && !this.props.isStarted) {
                this.props.vm.start();
            }
        }
        loadProject () {
            // tw: stop when loading new project
            this.props.vm.quit();
            return this.props.vm.loadProject(this.props.projectData)
                .then(() => {
                    // Modo (blocos x texto), placa, linguagem e código manual
                    // vêm salvos dentro do próprio projeto - ver
                    // lib/editor-state-persistence.js.
                    this.props.onRestoreEditorState(readEditorStateFromProject(this.props.vm));
                    this.props.onLoadedProject(this.props.loadingState, this.props.canSave);
                    // Wrap in a setTimeout because skin loading in
                    // the renderer can be async.
                    setTimeout(() => this.props.onSetProjectUnchanged());

                    // If the vm is not running, call draw on the renderer manually
                    // This draws the state of the loaded project with no blocks running
                    // which closely matches the 2.0 behavior, except for monitors–
                    // 2.0 runs monitors and shows updates (e.g. timer monitor)
                    // before the VM starts running other hat blocks.
                    if (!this.props.isStarted) {
                        // Wrap in a setTimeout because skin loading in
                        // the renderer can be async.
                        // Sem palco montado não existe renderer (ver
                        // containers/stage.jsx, que é quem faz o attach).
                        setTimeout(() => {
                            if (this.props.vm.renderer) {
                                this.props.vm.renderer.draw();
                            }
                        });
                    }
                })
                .catch(e => {
                    this.props.onError(e);
                });
        }
        render () {
            const {
                /* eslint-disable no-unused-vars */
                fontsLoaded,
                loadingState,
                locale,
                messages,
                isStarted,
                onError: onErrorProp,
                onLoadedProject: onLoadedProjectProp,
                onRestoreEditorState,
                onSetProjectUnchanged,
                projectData,
                selectedBoard,
                /* eslint-enable no-unused-vars */
                isLoadingWithId: isLoadingWithIdProp,
                vm,
                ...componentProps
            } = this.props;
            return (
                <WrappedComponent
                    isLoading={isLoadingWithIdProp}
                    vm={vm}
                    {...componentProps}
                />
            );
        }
    }

    VMManager.propTypes = {
        canSave: PropTypes.bool,
        cloudHost: PropTypes.string,
        fontsLoaded: PropTypes.bool,
        isLoadingWithId: PropTypes.bool,
        isPlayerOnly: PropTypes.bool,
        isStarted: PropTypes.bool,
        loadingState: PropTypes.oneOf(LoadingStates),
        locale: PropTypes.string,
        messages: PropTypes.objectOf(PropTypes.string),
        onError: PropTypes.func,
        onLoadedProject: PropTypes.func,
        onRestoreEditorState: PropTypes.func,
        onSetProjectUnchanged: PropTypes.func,
        projectData: PropTypes.oneOfType([PropTypes.object, PropTypes.string]),
        projectId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        selectedBoard: PropTypes.string,
        username: PropTypes.string,
        vm: PropTypes.instanceOf(VM).isRequired
    };

    const mapStateToProps = state => {
        const loadingState = state.scratchGui.projectState.loadingState;
        return {
            fontsLoaded: state.scratchGui.fontsLoaded,
            isLoadingWithId: getIsLoadingWithId(loadingState),
            locale: state.locales.locale,
            messages: state.locales.messages,
            projectData: state.scratchGui.projectState.projectData,
            projectId: state.scratchGui.projectState.projectId,
            selectedBoard: state.scratchGui.selectedBoard,
            loadingState: loadingState,
            isPlayerOnly: state.scratchGui.mode.isPlayerOnly,
            isStarted: state.scratchGui.vmStatus.started
        };
    };

    const mapDispatchToProps = dispatch => ({
        onError: error => dispatch(projectError(error)),
        onLoadedProject: (loadingState, canSave) =>
            dispatch(onLoadedProject(loadingState, canSave, true)),
        onRestoreEditorState: editorState => dispatch(restoreEditorState(editorState)),
        onSetProjectUnchanged: () => dispatch(setProjectUnchanged())
    });

    // Allow incoming props to override redux-provided props. Used to mock in tests.
    const mergeProps = (stateProps, dispatchProps, ownProps) => Object.assign(
        {}, stateProps, dispatchProps, ownProps
    );

    return connect(
        mapStateToProps,
        mapDispatchToProps,
        mergeProps
    )(VMManager);
};

export default vmManagerHOC;
