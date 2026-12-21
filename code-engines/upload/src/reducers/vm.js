import VM from 'scratch-vm';
import storage from '../lib/storage';
import {MAXIMUM_CLOUD_VARIABLES} from '../lib/tw-cloud-limits';

// Upload Mode — extensões de hardware (auto-carregadas)
import {
    UploadOutputExtension,
    UploadInputExtension,
    UploadSensorsExtension,
    UploadSerialExtension,
    UploadActuatorsExtension,
    UploadControlExtension,
    UploadOperatorsExtension
} from '../lib/upload-mode-extension';

// Artbot e Vision Lab — extensões separadas, não auto-carregadas (entram pelo
// "Adicionar Extensão")
import ArtbotExtension from '../lib/artbot-extension';
import MLVisionExtension from '../lib/ml-vision-extension';

// Placas ao vivo (Web Serial) — não auto-carregadas: o usuário escolhe uma
// no modal de "Conectar" e só essa é carregada.
import PiBoardExtension from '../lib/piboard-extension';
import Esp32Extension from '../lib/esp32-extension';

const SET_VM = 'scratch-gui/vm/SET_VM';
const defaultVM = new VM();
defaultVM.setCompatibilityMode(true);
defaultVM.runtime.cloudOptions.limit = MAXIMUM_CLOUD_VARIABLES;
defaultVM.attachStorage(storage);

// Registrar extensões Upload Mode como builtins
defaultVM.extensionManager.addBuiltinExtension('uploadOutput', UploadOutputExtension);
defaultVM.extensionManager.addBuiltinExtension('uploadInput', UploadInputExtension);
defaultVM.extensionManager.addBuiltinExtension('uploadSensors', UploadSensorsExtension);
defaultVM.extensionManager.addBuiltinExtension('uploadSerial', UploadSerialExtension);
defaultVM.extensionManager.addBuiltinExtension('uploadActuators', UploadActuatorsExtension);
defaultVM.extensionManager.addBuiltinExtension('uploadControl', UploadControlExtension);
defaultVM.extensionManager.addBuiltinExtension('uploadOperators', UploadOperatorsExtension);

// Artbot e Vision Lab: registrados mas NÃO auto-carregados
defaultVM.extensionManager.addBuiltinExtension('artbot', ArtbotExtension);
// O id tem que ser igual ao EXTENSION_ID da extensão e ao extensionId do
// cartão na biblioteca (ver lib/libraries/extensions/index.jsx) - é por ele
// que o clique no cartão encontra a extensão.
defaultVM.extensionManager.addBuiltinExtension('mlVision', MLVisionExtension);

// Placas ao vivo: registradas mas NÃO auto-carregadas (ver connect-board-modal)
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
