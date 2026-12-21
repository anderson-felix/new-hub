import VM from 'scratch-vm';
import storage from '../lib/storage';
import {MAXIMUM_CLOUD_VARIABLES} from '../lib/tw-cloud-limits';
import MLVisionExtension from '../lib/ml-vision-extension';
import PiBoardExtension from '../lib/piboard-extension';
import Esp32Extension from '../lib/esp32-extension';

const SET_VM = 'scratch-gui/vm/SET_VM';
const defaultVM = new VM();
defaultVM.setCompatibilityMode(true);
defaultVM.runtime.cloudOptions.limit = MAXIMUM_CLOUD_VARIABLES;
defaultVM.attachStorage(storage);
defaultVM.extensionManager.addBuiltinExtension('mlVision', MLVisionExtension);
defaultVM.extensionManager.addBuiltinExtension('piboard', PiBoardExtension);
defaultVM.extensionManager.addBuiltinExtension('esp32', Esp32Extension);
const initialState = defaultVM;

const reducer = function (state, action) {
    if (typeof state === 'undefined') state = initialState;
    switch (action.type) {
    case SET_VM:
        return action.vm;
    default:
        return state;
    }
};
const setVM = function (vm) {
    return {
        type: SET_VM,
        vm: vm
    };
};

export {
    reducer as default,
    initialState as vmInitialState,
    setVM
};
