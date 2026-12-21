import React from 'react';
import ReactDOM from 'react-dom';
import {connect} from 'react-redux';
import 'engine-src/lib/tw-polyfill';
import GUI from 'engine-src/containers/gui.jsx';
import AppStateHOC from 'engine-src/lib/app-state-hoc.jsx';
import AddonHooks from 'engine-src/addons/hooks';
import {observeBoardBusy} from 'engine-src/lib/board-busy';
import {setHubActions} from 'engine-src/lib/hub-actions';
import {setProjectUnchanged} from 'engine-src/reducers/project-changed';
import {LoadingState, onFetchedProjectData, setProjectId} from 'engine-src/reducers/project-state';

// Supply local bytes at the point where the fork would receive a fetched project.
// Its VM manager then restores targets, assets and the Upload editor's Redux state.
class LocalProject extends React.Component {
    constructor(props) {
        super(props);
        this.state = {prepared: false};
    }
    componentDidMount() {
        this.props.dispatch(setProjectId('hub'));
        this.props.dispatch(onFetchedProjectData(this.props.bytes, LoadingState.FETCHING_WITH_ID));
        this.setState({prepared: true});
    }
    render() {
        // The standalone GUI throws project errors during render. Let the host
        // display its recovery controls instead of rendering that error screen.
        if (!this.state.prepared || this.props.loadFailed) return null;
        return React.createElement(GUI, {
            basePath: process.env.ROOT, canSave: false,
            onVmInit: this.props.onVmInit, onProjectLoaded: this.props.onReady
        });
    }
}

const Editor = AppStateHOC(connect(state => ({
    loadFailed: Boolean(state.scratchGui.projectState.error)
}))(LocalProject));

const mode = process.env.ROOT.split('/').filter(Boolean).pop();
function enableStyles(enabled) {
    for (const style of document.querySelectorAll('[data-code-engine="' + mode + '"]')) {
        style.media = enabled ? 'all' : 'not all';
    }
}

// A pending script may finish after navigation back to the folder.
enableStyles(false);

export function mount(node, bytes, {onReady, onError, onBoardBusy, onChange, onNativeUpload, onNativeExport}) {
    let vm;
    let store;
    let loaded = false;
    let readyTimer;
    // Restoration and initial rendering may emit VM mutations. Start tracking
    // only after the initial project loads. A later import replaces its contents.
    const loadedProject = () => {
        if (loaded) {
            onChange();
            return;
        }
        clearTimeout(readyTimer);
        readyTimer = setTimeout(() => {
            loaded = true;
            vm.on('PROJECT_CHANGED', onChange);
            onReady();
        });
    };
    const globals = ['vm', 'ScratchBlocks', 'ReduxStore', 'Recolor'].map(key =>
        [key, Object.getOwnPropertyDescriptor(window, key)]);
    const rootStyle = document.documentElement.style;
    const previousColors = new Map(Array.from(rootStyle, key => [key, rootStyle.getPropertyValue(key)]));
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const previousTheme = themeMeta && themeMeta.content;
    enableStyles(true);
    GUI.setAppElement(node);
    const stopObservingBoard = observeBoardBusy(onBoardBusy);
    setHubActions({upload: onNativeUpload, exportProject: onNativeExport});
    let unsubscribe;
    let ownedColors;
    function dispose() {
        clearTimeout(readyTimer);
        if (loaded) vm.off('PROJECT_CHANGED', onChange);
        stopObservingBoard();
        setHubActions({});
        unsubscribe?.();
        try {
            ReactDOM.unmountComponentAtNode(node);
            if (vm) {
                vm.quit();
                // The fork keeps a singleton VM. Release project targets between users and routes.
                vm.clear();
                const audio = vm.runtime.audioEngine?.audioContext;
                if (audio?.state === 'running') audio.suspend().catch(() => {});
            }
        } finally {
            AddonHooks.appStateStore = null;
            enableStyles(false);
            for (const key of ownedColors) {
                if (previousColors.has(key)) rootStyle.setProperty(key, previousColors.get(key));
                else rootStyle.removeProperty(key);
            }
            if (themeMeta) themeMeta.content = previousTheme;
            else document.querySelector('meta[name="theme-color"]')?.remove();
            for (const [key, descriptor] of globals) {
                if (descriptor) Object.defineProperty(window, key, descriptor);
                else delete window[key];
            }
        }
    }
    try {
        const wrapper = ReactDOM.render(React.createElement(Editor, {
            bytes, onReady: loadedProject, onVmInit: instance => {
                vm = instance;
                window.vm = vm;
                const audio = vm.runtime.audioEngine?.audioContext;
                if (audio?.state === 'suspended') audio.resume().catch(() => {});
            }
        }), node);
        store = wrapper.store;
        unsubscribe = store.subscribe(() => {
            const {error} = store.getState().scratchGui.projectState;
            if (error) onError(String(error));
        });
    } finally {
        ownedColors = Array.from(rootStyle).filter(key => key.startsWith('--') &&
            previousColors.get(key) !== rootStyle.getPropertyValue(key));
        if (!unsubscribe) dispose();
    }
    return {
        exportProject: () => vm.saveProjectSb3(),
        markSaved: () => store.dispatch(setProjectUnchanged()),
        dispose
    };
}
