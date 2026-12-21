/**
 * Configurações e comandos do protocolo STK500v1. Porta direta de
 * `hub-web/src/_base/lib/serialConfig.ts`.
 */

export const uploadConfig = {
    BOOTLOADER_START_DELAY: 700,
    UPLOAD_BAUD_RATE: 115200,
    PAGE_SIZE: 128
};

export const STK = {
    OK: 0x10,
    FAILED: 0x11,
    UNKNOWN: 0x12,
    NODEVICE: 0x13,
    IN_SYNC: 0x14,
    NOSYNC: 0x15,
    CRC_EOP: 0x20, // Fim do pacote (obrigatório)
    GET_SYNC: 0x30, // Handshake inicial
    GET_SIGN_ON: 0x31,
    SET_DEVICE: 0x42,
    SET_DEVICE_EXT: 0x45,
    ENTER_PROGMODE: 0x50, // Entrar no modo de programação
    LEAVE_PROGMODE: 0x51, // Sair do modo de programação (reboot)
    CHIP_ERASE: 0x52,
    LOAD_ADDRESS: 0x55, // Definir endereço
    PROG_PAGE: 0x64, // Escrever página de dados
    READ_PAGE: 0x74,
    READ_SIGN: 0x75
};
