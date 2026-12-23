/**
 * Traduções próprias do PiCode.
 *
 * Não colocar estas mensagens em `src/lib/tw-translations/generated-translations.json`:
 * aquele arquivo é gerado automaticamente pelo scratch-l10n do TurboWarp e qualquer
 * edição manual é perdida na próxima atualização.
 *
 * O texto em inglês fica no `defaultMessage` de cada `defineMessages`, então aqui
 * só entram os outros idiomas.
 */
const picodeTranslations = {
    'pt-br': {
        'picode.extensionTags.default': 'Padrão',
        'picode.libraryTags.robots': 'Robôs',
        'picode.library.favoritesTag': 'Favoritos',
        // "Vision Lab" é nome de marca: fica igual em todos os idiomas, mas
        // precisa estar aqui para o React Intl não acusar mensagem faltando.
        'gui.extension.mlvision.name': 'Vision Lab',
        'gui.extension.mlvision.description': 'Classifique o vídeo da câmera com seu próprio modelo treinado.',
        // PiBoard® é nome de marca: não traduzir.
        'gui.extension.piboard.name': 'PiBoard',
        'gui.extension.piboard.description': 'Use os blocos da placa em tempo real no palco.',
        'piboard.connectButton': 'Conectar placa',
        'piboard.disconnectButton': 'Desconectar placa',
        'piboard.isConnected': 'placa conectada?',
        'piboard.setPin': 'definir pino [PIN] como [STATE]',
        'piboard.setPwm': 'definir intensidade do pino [PIN] como [VALUE]',
        'piboard.trafficLight': 'definir luz [COLOR] como [STATE]',
        'piboard.moveServo': 'mover servo no pino [PIN] para [DEGREE]',
        'piboard.readDigital': 'pino digital [PIN] ligado?',
        'piboard.readAnalog': 'pino analógico [PIN]',
        'piboard.buttonPressed': 'botão da placa pressionado?',
        'piboard.ultrasonic': 'distância trig [TRIG] eco [ECHO] em [UNIT]',
        'piboard.runMotor': 'acionar motor [MOTOR] [DIRECTION]',
        'piboard.runMotorAtSpeed': 'acionar motor [MOTOR] [DIRECTION] com velocidade [SPEED]',
        'piboard.stopMotor': 'parar motor [MOTOR]',
        'piboard.stateOn': 'ligado',
        'piboard.stateOff': 'desligado',
        'piboard.colorRed': 'vermelha',
        'piboard.colorYellow': 'amarela',
        'piboard.colorGreen': 'verde',
        'piboard.unitCm': 'cm',
        'piboard.unitInch': 'pol',
        'piboard.motorAll': 'A e B',
        'piboard.clockwise': 'horário',
        'piboard.counterClockwise': 'anti-horário',
        'piboard.unsupported':
            'Este navegador não tem suporte a portas seriais. Use o Chrome, Edge ou Opera no computador.',
        'piboard.connecting': 'Conectando à placa…',
        'piboard.connected': 'Placa conectada!',
        'piboard.disconnected': 'Placa desconectada.',
        'piboard.connectionFailed':
            'Não foi possível conectar à placa. Verifique o cabo e feche outros programas que estejam usando a porta.',
        'piboard.connectionLost':
            'A conexão com a placa caiu. Verifique o cabo e conecte novamente.',
        'piboard.portBusy':
            'Não foi possível abrir a porta: parece que outro programa está usando-a (Arduino IDE, um monitor ' +
            'serial…). Feche-o, desconecte e conecte a placa de novo, e tente outra vez.',
        'piboard.boardNotResponding':
            'A porta abriu, mas a placa não respondeu. Verifique se o firmware do PiCode está gravado na ' +
            'placa e se o cabo passa dados (não é só de carga).',
        'piboard.gestureLost':
            'O navegador bloqueou o pedido de conexão. Clique em "Conectar placa" de novo.',

        // ESP32® é nome de marca: não traduzir.
        'gui.extension.esp32.name': 'ESP32',
        'gui.extension.esp32.description': 'Controle uma placa ESP32 rodando MicroPython.',
        'esp32.connectButton': 'Conectar ESP32',
        'esp32.disconnectButton': 'Desconectar ESP32',
        'esp32.isConnected': 'ESP32 conectado?',
        'esp32.setPin': 'definir pino [PIN] como [STATE]',
        'esp32.setPwm': 'definir intensidade do pino [PIN] como [VALUE]',
        'esp32.moveServo': 'mover servo no pino [PIN] para [DEGREE]',
        'esp32.readDigital': 'pino digital [PIN] ligado?',
        'esp32.readAnalog': 'pino analógico [PIN]',
        'esp32.ultrasonic': 'distância trig [TRIG] eco [ECHO] em [UNIT]',
        'esp32.stateOn': 'ligado',
        'esp32.stateOff': 'desligado',
        'esp32.unitCm': 'cm',
        'esp32.unitInch': 'pol',
        'esp32.unsupported':
            'Este navegador não tem suporte a portas seriais. Use o Chrome, Edge ou Opera no computador.',
        'esp32.connecting': 'Conectando ao ESP32…',
        'esp32.connected': 'ESP32 conectado!',
        'esp32.disconnected': 'ESP32 desconectado.',
        'esp32.connectionFailed':
            'Não foi possível conectar ao ESP32. Verifique o cabo e feche outros programas que estejam usando a porta.',
        'esp32.connectionLost':
            'A conexão com o ESP32 caiu. Verifique o cabo e conecte novamente.',
        'esp32.noMicroPython':
            'A placa não respondeu como uma placa MicroPython. Confira se o MicroPython está gravado nela e ' +
            'se nenhum outro programa está usando a porta.',
        'esp32.portBusy':
            'Não foi possível abrir a porta: parece que outro programa está usando-a (Arduino IDE, Thonny, ' +
            'PuTTY…). Feche-o, desconecte e conecte a placa de novo, e tente outra vez.',
        'esp32.gestureLost':
            'O navegador bloqueou o pedido de conexão. Clique em "Conectar ESP32" de novo.',
        'esp32.flashButton': 'Baixar MicroPython na placa',
        'esp32.flashSuccess': 'MicroPython instalado e ESP32 conectado!',
        'esp32.modal.title': 'Conectar ESP32',
        'esp32.modal.subtitle': 'Placa ESP32 via cabo USB (Web Serial)',
        'esp32.modal.tip':
            'Se a placa for nova ou estiver com código C++, clique em "Baixar MicroPython na placa" antes de ' +
            'conectar. Caso a gravação não comece, segure o botão BOOT por alguns segundos.',
        'esp32.modal.statusConnected': 'Conectado',
        'esp32.modal.statusDisconnected': 'Desconectado',
        'esp32.modal.statusConnecting': 'Conectando…',
        'esp32.modal.statusChecking': 'Verificando MicroPython…',
        'esp32.modal.statusDownloading': 'Baixando firmware…',
        'esp32.modal.statusFlashing': 'Gravando MicroPython…',
        'esp32.modal.statusRebooting': 'Reiniciando placa…',
        'esp32.modal.progressTitle': 'Progresso da gravação',
        'esp32.modal.reflashButton': 'Reinstalar MicroPython na placa',
        'esp32.modal.checkingMessage': 'Verificando se o MicroPython está instalado na placa…',
        'esp32.modal.autoFlashingHint':
            'MicroPython não encontrado na placa. Instalando automaticamente… Se a gravação não iniciar, ' +
            'segure o botão BOOT por alguns segundos.',
        'esp32.modal.flashingHint':
            'Baixando e gravando o MicroPython na placa. Se a gravação não iniciar, segure o botão BOOT por ' +
            'alguns segundos.',
        'esp32.loader.checkingTitle': 'Verificando sua placa…',
        'esp32.loader.checkingSubtitle': 'Conferindo automaticamente se o MicroPython já está instalado.',
        'esp32.loader.needsPrepTitle': 'Sua placa precisa ser preparada para este ambiente',
        'esp32.loader.needsPrepSubtitle':
            'Iniciando a preparação automática com MicroPython. Isso pode levar alguns minutos — se não começar, ' +
            'segure o botão BOOT por alguns segundos.',
        'esp32.loader.downloadingSubtitle': 'Baixando o firmware do MicroPython…',
        'esp32.loader.flashingTitle': 'Preparando sua placa com MicroPython…',
        'esp32.loader.flashingSubtitle':
            'Não desconecte o cabo USB. Se a gravação não iniciar, segure o botão BOOT por alguns segundos.',
        'esp32.loader.rebootingTitle': 'Finalizando a preparação…',
        'esp32.loader.rebootingSubtitle': 'Reiniciando o ESP32 e conectando ao ambiente.',
        'esp32.loader.connectedTitle': 'ESP32 conectado!',
        'esp32.loader.connectedSubtitle': 'Sua placa já está pronta para uso no Palco.',
        'esp32.loader.preparedTitle': 'Placa preparada e conectada!',
        'esp32.loader.preparedSubtitle': 'O MicroPython foi instalado e seu ESP32 está pronto para este ambiente.',
        'esp32.loader.failureTitle': 'Não foi possível preparar a placa',
        'esp32.loader.closeButton': 'Fechar'
    },
    'pt': {
        'picode.extensionTags.default': 'Padrão',
        'picode.libraryTags.robots': 'Robôs',
        'picode.library.favoritesTag': 'Favoritos',
        'gui.extension.mlvision.name': 'Vision Lab',
        'gui.extension.mlvision.description': 'Classifique o vídeo da câmara com o seu próprio modelo treinado.',
        'gui.extension.piboard.name': 'PiBoard',
        'gui.extension.piboard.description': 'Use os blocos da placa em tempo real no palco.',
        'piboard.connectButton': 'Ligar placa',
        'piboard.disconnectButton': 'Desligar placa',
        'piboard.isConnected': 'placa ligada?',
        'piboard.setPin': 'definir pino [PIN] como [STATE]',
        'piboard.setPwm': 'definir intensidade do pino [PIN] como [VALUE]',
        'piboard.trafficLight': 'definir luz [COLOR] como [STATE]',
        'piboard.moveServo': 'mover servo no pino [PIN] para [DEGREE]',
        'piboard.readDigital': 'pino digital [PIN] ligado?',
        'piboard.readAnalog': 'pino analógico [PIN]',
        'piboard.buttonPressed': 'botão da placa premido?',
        'piboard.ultrasonic': 'distância trig [TRIG] eco [ECHO] em [UNIT]',
        'piboard.runMotor': 'acionar motor [MOTOR] [DIRECTION]',
        'piboard.runMotorAtSpeed': 'acionar motor [MOTOR] [DIRECTION] com velocidade [SPEED]',
        'piboard.stopMotor': 'parar motor [MOTOR]',
        'piboard.stateOn': 'ligado',
        'piboard.stateOff': 'desligado',
        'piboard.colorRed': 'vermelha',
        'piboard.colorYellow': 'amarela',
        'piboard.colorGreen': 'verde',
        'piboard.unitCm': 'cm',
        'piboard.unitInch': 'pol',
        'piboard.motorAll': 'A e B',
        'piboard.clockwise': 'horário',
        'piboard.counterClockwise': 'anti-horário',
        'piboard.unsupported':
            'Este navegador não tem suporte a portas série. Use o Chrome, Edge ou Opera no computador.',
        'piboard.connecting': 'A ligar à placa…',
        'piboard.connected': 'Placa ligada!',
        'piboard.disconnected': 'Placa desligada.',
        'piboard.connectionFailed':
            'Não foi possível ligar à placa. Verifique o cabo e feche outros programas que estejam a usar a porta.',
        'piboard.connectionLost':
            'A ligação à placa caiu. Verifique o cabo e ligue novamente.',
        'piboard.portBusy':
            'Não foi possível abrir a porta: parece que outro programa a está a usar (Arduino IDE, um monitor ' +
            'série…). Feche-o, desligue e ligue a placa de novo, e tente outra vez.',
        'piboard.boardNotResponding':
            'A porta abriu, mas a placa não respondeu. Verifique se o firmware do PiCode está gravado na ' +
            'placa e se o cabo passa dados (não é só de carga).',
        'piboard.gestureLost':
            'O navegador bloqueou o pedido de ligação. Clique em "Ligar placa" de novo.',

        'gui.extension.esp32.name': 'ESP32',
        'gui.extension.esp32.description': 'Controle uma placa ESP32 a correr MicroPython.',
        'esp32.connectButton': 'Ligar ESP32',
        'esp32.disconnectButton': 'Desligar ESP32',
        'esp32.isConnected': 'ESP32 ligado?',
        'esp32.setPin': 'definir pino [PIN] como [STATE]',
        'esp32.setPwm': 'definir intensidade do pino [PIN] como [VALUE]',
        'esp32.moveServo': 'mover servo no pino [PIN] para [DEGREE]',
        'esp32.readDigital': 'pino digital [PIN] ligado?',
        'esp32.readAnalog': 'pino analógico [PIN]',
        'esp32.ultrasonic': 'distância trig [TRIG] eco [ECHO] em [UNIT]',
        'esp32.stateOn': 'ligado',
        'esp32.stateOff': 'desligado',
        'esp32.unitCm': 'cm',
        'esp32.unitInch': 'pol',
        'esp32.unsupported':
            'Este navegador não tem suporte a portas série. Use o Chrome, Edge ou Opera no computador.',
        'esp32.connecting': 'A ligar ao ESP32…',
        'esp32.connected': 'ESP32 ligado!',
        'esp32.disconnected': 'ESP32 desligado.',
        'esp32.connectionFailed':
            'Não foi possível ligar ao ESP32. Verifique o cabo e feche outros programas que estejam a usar a porta.',
        'esp32.connectionLost':
            'A ligação ao ESP32 caiu. Verifique o cabo e ligue novamente.',
        'esp32.noMicroPython':
            'A placa não respondeu como uma placa MicroPython. Verifique se o MicroPython está gravado nela e ' +
            'se nenhum outro programa está a usar a porta.',
        'esp32.portBusy':
            'Não foi possível abrir a porta: parece que outro programa a está a usar (Arduino IDE, Thonny, ' +
            'PuTTY…). Feche-o, desligue e ligue a placa de novo, e tente outra vez.',
        'esp32.gestureLost':
            'O navegador bloqueou o pedido de ligação. Clique em "Ligar ESP32" de novo.',
        'esp32.flashButton': 'Transferir MicroPython para a placa',
        'esp32.flashSuccess': 'MicroPython instalado e ESP32 ligado!',
        'esp32.modal.title': 'Ligar ESP32',
        'esp32.modal.subtitle': 'Placa ESP32 via cabo USB (Web Serial)',
        'esp32.modal.tip':
            'Se a placa for nova ou tiver código C++, clique em "Transferir MicroPython para a placa" antes de ' +
            'ligar. Caso a gravação não comece, mantenha o botão BOOT premido durante alguns segundos.',
        'esp32.modal.statusConnected': 'Ligado',
        'esp32.modal.statusDisconnected': 'Desligado',
        'esp32.modal.statusConnecting': 'A ligar…',
        'esp32.modal.statusChecking': 'A verificar MicroPython…',
        'esp32.modal.statusDownloading': 'A transferir firmware…',
        'esp32.modal.statusFlashing': 'A gravar MicroPython…',
        'esp32.modal.statusRebooting': 'A reiniciar a placa…',
        'esp32.modal.progressTitle': 'Progresso da gravação',
        'esp32.modal.reflashButton': 'Reinstalar MicroPython na placa',
        'esp32.modal.checkingMessage': 'A verificar se o MicroPython está instalado na placa…',
        'esp32.modal.autoFlashingHint':
            'MicroPython não encontrado na placa. A instalar automaticamente… Se a gravação não começar, ' +
            'mantenha o botão BOOT premido durante alguns segundos.',
        'esp32.modal.flashingHint':
            'A transferir e gravar o MicroPython na placa. Se a gravação não começar, mantenha o botão BOOT ' +
            'premido durante alguns segundos.',
        'esp32.loader.checkingTitle': 'A verificar a sua placa…',
        'esp32.loader.checkingSubtitle': 'A confirmar automaticamente se o MicroPython já está instalado.',
        'esp32.loader.needsPrepTitle': 'A sua placa precisa de ser preparada para este ambiente',
        'esp32.loader.needsPrepSubtitle':
            'A iniciar a preparação automática com MicroPython. Isto pode demorar alguns minutos — se não começar, ' +
            'mantenha o botão BOOT premido durante alguns segundos.',
        'esp32.loader.downloadingSubtitle': 'A transferir o firmware do MicroPython…',
        'esp32.loader.flashingTitle': 'A preparar a sua placa com MicroPython…',
        'esp32.loader.flashingSubtitle':
            'Não desligue o cabo USB. Se a gravação não começar, mantenha o botão BOOT premido durante alguns ' +
            'segundos.',
        'esp32.loader.rebootingTitle': 'A finalizar a preparação…',
        'esp32.loader.rebootingSubtitle': 'A reiniciar o ESP32 e a ligar ao ambiente.',
        'esp32.loader.connectedTitle': 'ESP32 ligado!',
        'esp32.loader.connectedSubtitle': 'A sua placa já está pronta para usar no Palco.',
        'esp32.loader.preparedTitle': 'Placa preparada e ligada!',
        'esp32.loader.preparedSubtitle': 'O MicroPython foi instalado e o seu ESP32 está pronto para este ambiente.',
        'esp32.loader.failureTitle': 'Não foi possível preparar a placa',
        'esp32.loader.closeButton': 'Fechar'
    },
    'es': {
        'picode.extensionTags.default': 'Predeterminado',
        'picode.libraryTags.robots': 'Robots',
        'picode.library.favoritesTag': 'Favoritos',
        'gui.extension.mlvision.name': 'Vision Lab',
        'gui.extension.mlvision.description': 'Clasifica el vídeo de la cámara con tu propio modelo entrenado.',
        'gui.extension.piboard.name': 'PiBoard',
        'gui.extension.piboard.description': 'Usa los bloques de la placa en tiempo real en el escenario.',
        'piboard.connectButton': 'Conectar placa',
        'piboard.disconnectButton': 'Desconectar placa',
        'piboard.isConnected': '¿placa conectada?',
        'piboard.setPin': 'poner pin [PIN] en [STATE]',
        'piboard.setPwm': 'poner intensidad del pin [PIN] en [VALUE]',
        'piboard.trafficLight': 'poner luz [COLOR] en [STATE]',
        'piboard.moveServo': 'mover servo del pin [PIN] a [DEGREE]',
        'piboard.readDigital': '¿pin digital [PIN] encendido?',
        'piboard.readAnalog': 'pin analógico [PIN]',
        'piboard.buttonPressed': '¿botón de la placa pulsado?',
        'piboard.ultrasonic': 'distancia trig [TRIG] eco [ECHO] en [UNIT]',
        'piboard.runMotor': 'activar motor [MOTOR] [DIRECTION]',
        'piboard.runMotorAtSpeed': 'activar motor [MOTOR] [DIRECTION] a velocidad [SPEED]',
        'piboard.stopMotor': 'parar motor [MOTOR]',
        'piboard.stateOn': 'encendido',
        'piboard.stateOff': 'apagado',
        'piboard.colorRed': 'roja',
        'piboard.colorYellow': 'amarilla',
        'piboard.colorGreen': 'verde',
        'piboard.unitCm': 'cm',
        'piboard.unitInch': 'pulg',
        'piboard.motorAll': 'A y B',
        'piboard.clockwise': 'horario',
        'piboard.counterClockwise': 'antihorario',
        'piboard.unsupported': 'Este navegador no admite puertos serie. Usa Chrome, Edge u Opera en el ordenador.',
        'piboard.connecting': 'Conectando con la placa…',
        'piboard.connected': '¡Placa conectada!',
        'piboard.disconnected': 'Placa desconectada.',
        'piboard.connectionFailed':
            'No se pudo conectar con la placa. Revisa el cable y cierra otros programas que estén usando el puerto.',
        'piboard.connectionLost':
            'Se perdió la conexión con la placa. Revisa el cable y vuelve a conectar.',
        'piboard.portBusy':
            'No se pudo abrir el puerto: parece que otro programa lo está usando (Arduino IDE, un monitor ' +
            'serie…). Ciérralo, desconecta y vuelve a conectar la placa, e inténtalo de nuevo.',
        'piboard.boardNotResponding':
            'El puerto se abrió, pero la placa no respondió. Comprueba que el firmware de PiCode esté ' +
            'grabado en la placa y que el cable transmita datos (no solo carga).',
        'piboard.gestureLost':
            'El navegador bloqueó la solicitud de conexión. Haz clic en "Conectar placa" de nuevo.',

        'gui.extension.esp32.name': 'ESP32',
        'gui.extension.esp32.description': 'Controla una placa ESP32 con MicroPython.',
        'esp32.connectButton': 'Conectar ESP32',
        'esp32.disconnectButton': 'Desconectar ESP32',
        'esp32.isConnected': '¿ESP32 conectado?',
        'esp32.setPin': 'poner pin [PIN] en [STATE]',
        'esp32.setPwm': 'poner intensidad del pin [PIN] en [VALUE]',
        'esp32.moveServo': 'mover servo del pin [PIN] a [DEGREE]',
        'esp32.readDigital': '¿pin digital [PIN] encendido?',
        'esp32.readAnalog': 'pin analógico [PIN]',
        'esp32.ultrasonic': 'distancia trig [TRIG] eco [ECHO] en [UNIT]',
        'esp32.stateOn': 'encendido',
        'esp32.stateOff': 'apagado',
        'esp32.unitCm': 'cm',
        'esp32.unitInch': 'pulg',
        'esp32.unsupported': 'Este navegador no admite puertos serie. Usa Chrome, Edge u Opera en el ordenador.',
        'esp32.connecting': 'Conectando con el ESP32…',
        'esp32.connected': '¡ESP32 conectado!',
        'esp32.disconnected': 'ESP32 desconectado.',
        'esp32.connectionFailed':
            'No se pudo conectar con el ESP32. Revisa el cable y cierra otros programas que estén usando el puerto.',
        'esp32.connectionLost':
            'Se perdió la conexión con el ESP32. Revisa el cable y vuelve a conectar.',
        'esp32.noMicroPython':
            'La placa no respondió como una placa MicroPython. Comprueba que MicroPython esté grabado en ella y ' +
            'que ningún otro programa esté usando el puerto.',
        'esp32.portBusy':
            'No se pudo abrir el puerto: parece que otro programa lo está usando (Arduino IDE, Thonny, ' +
            'PuTTY…). Ciérralo, desconecta y vuelve a conectar la placa, e inténtalo de nuevo.',
        'esp32.gestureLost':
            'El navegador bloqueó la solicitud de conexión. Haz clic en "Conectar ESP32" de nuevo.'
    },
    'en': {
        'esp32.loader.checkingTitle': 'Checking your board…',
        'esp32.loader.needsPrepTitle': 'Your board needs to be prepared for this environment',
        'esp32.loader.needsPrepSubtitle':
            'Starting the automatic setup with MicroPython. This can take a few minutes. If it does not start, hold the BOOT button for a few seconds.',
        'esp32.loader.downloadingSubtitle': 'Downloading the MicroPython firmware…',
        'esp32.loader.flashingTitle': 'Preparing your board with MicroPython…',
        'esp32.loader.flashingSubtitle':
            'Do not disconnect the USB cable. If the upload does not start, hold the BOOT button for a few seconds.',
        'esp32.loader.rebootingTitle': 'Finishing the setup…',
        'esp32.loader.rebootingSubtitle': 'Restarting the ESP32 and connecting to the environment.',
        'esp32.loader.preparedTitle': 'Board prepared and connected!',
        'esp32.loader.preparedSubtitle': 'MicroPython was installed and your ESP32 is ready for this environment.',
        'esp32.loader.failureTitle': 'The board could not be prepared'
    }
};

const addPicodeTranslations = editorMessages => {
    for (const locale of Object.keys(editorMessages)) {
        const toMixIn = picodeTranslations[locale.toLowerCase()];
        if (toMixIn) {
            Object.assign(editorMessages[locale], toMixIn);
        }
    }
};

export default addPicodeTranslations;
