/**
 * Extensões Upload Mode — agregador.
 * Exporta todas as 9 extensões de hardware. Artbot é importada separadamente.
 */

export {default as UploadOutputExtension} from './output';
export {default as UploadInputExtension} from './input';
export {default as UploadSensorsExtension} from './sensors';
export {default as UploadSerialExtension} from './serial';
export {default as UploadActuatorsExtension} from './actuators';
export {default as UploadControlExtension} from './control';
export {default as UploadOperatorsExtension} from './operators';

/**
 * IDs para auto-load em vm-manager-hoc.jsx.
 * Ordem importa: aparece na paleta na mesma ordem.
 */
export const UPLOAD_MODE_EXTENSION_IDS = [
    'uploadOutput',
    'uploadInput',
    'uploadSensors',
    'uploadSerial',
    'uploadActuators',
    'uploadControl',
    'uploadOperators'
];
