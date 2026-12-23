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
        // A variável padrão do projeto novo entra pelo scratch-l10n como
        // "minha variável" - e ela vira identificador no código da placa, onde
        // acento não existe (ver lib/safe-variable-name.js). Como o diálogo de
        // criar/renomear já impede acento, esta era a última porta por onde um
        // entrava sem passar por lá.
        'gui.defaultProject.variable': 'minha variavel',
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
        'piboard.flashingFirmware': 'Instalando firmware do PiCode na placa…',
        'piboard.connected': 'Placa conectada!',
        'piboard.disconnected': 'Placa desconectada.',
        'piboard.connectionFailed':
            'Não foi possível conectar à placa. Verifique o cabo e feche outros programas que estejam usando a porta.',
        'piboard.connectionLost':
            'A conexão com a placa caiu. Verifique o cabo e conecte novamente.',
        'piboard.portBusy':
            'Não foi possível abrir a porta: parece que outro programa está usando-a (Arduino IDE, um monitor ' +
            'serial…). Feche-o, desconecte e conecte a placa de novo, e tente outra vez.',
        'piboard.gestureLost':
            'O navegador bloqueou o pedido de conexão. Clique em "Conectar placa" de novo.',
        'piboard.boardNotResponding':
            'A porta abriu, mas a placa não respondeu. Verifique se o firmware do PiCode está gravado na ' +
            'placa e se o cabo é de dados (não só de carga).',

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

        // Blocos do Upload Mode (uploadMode.*): o `default` de cada bloco já
        // está em português, então essas entradas aqui são só pra manter
        // consistência e documentar o texto — quem realmente precisa da
        // entrada é o locale 'en' logo abaixo.
        'uploadMode.control.name': 'Controle',
        'uploadMode.control.wait': 'espere [TIME] ms',
        'uploadMode.control.if': 'se [CONDITION] entao',
        'uploadMode.control.ifElse': 'se [CONDITION] entao',
        'uploadMode.control.repeat': 'repita [TIMES] vezes',
        'uploadMode.control.while': 'enquanto [CONDITION]',
        'uploadMode.control.forever': 'para sempre',
        'uploadMode.input.name': 'Entrada',
        'uploadMode.input.readDigitalPin': 'leitura digital no pino [PIN]',
        'uploadMode.input.readAnalogPin': 'leitura analogica no pino [PIN]',
        'uploadMode.input.setPullup': 'ligar pullup no pino [PIN]',
        'uploadMode.output.name': 'Saída',
        'uploadMode.output.setDigitalPin': 'coloque o pino [PIN] em nivel [STATE]',
        'uploadMode.output.setPwmPin': 'coloque o pino PWM [PIN] em [VALUE]',
        'uploadMode.output.motorControl': 'Acionar motor [MOTOR] no sentido [DIRECAO]',
        'uploadMode.output.motorControlPwm':
            'Acionar motor [MOTOR] no sentido [DIRECAO] com velocidade [VELOCIDADE]',
        'uploadMode.output.motorStop': 'Desligar motor [MOTOR]',
        'uploadMode.sensors.name': 'Sensores',
        'uploadMode.sensors.ultrasonicRead': 'Ultrassonico com disparo [TRIG] e eco [ECHO] em [UNIT]',
        'uploadMode.sensors.ldrRead': 'luminosidade do ldr',
        'uploadMode.sensors.buttonRead': 'botao da placa pressionado',
        'uploadMode.serial.name': 'Serial',
        'uploadMode.serial.print': 'escrever [CONTENT] na porta serial',
        'uploadMode.operators.name': 'Operadores',
        'uploadMode.operators.not': 'nao [OPERAND]',
        'uploadMode.operators.map': 'map [VALUE] de ( [FROM_LOW] a [FROM_HIGH] ) para ( [TO_LOW] a [TO_HIGH] )',
        'uploadMode.actuators.name': 'Atuadores',
        'uploadMode.actuators.playTone': 'tocar pino [PIN] com frequencia de [FREQUENCY] Hz por [DURATION] ms',
        'uploadMode.actuators.playNote': 'tocar pino [PIN] com a nota [NOTE] por [DURATION] ms',
        'uploadMode.actuators.servoMove': 'mover servo no pino [PIN] para [DEGREE]',
        'codeHub.uploadButton.title': 'Compilar e carregar código na placa'
    },
    'pt': {
        'picode.extensionTags.default': 'Padrão',
        // A variável padrão do projeto novo entra pelo scratch-l10n como
        // "minha variável" - e ela vira identificador no código da placa, onde
        // acento não existe (ver lib/safe-variable-name.js). Como o diálogo de
        // criar/renomear já impede acento, esta era a última porta por onde um
        // entrava sem passar por lá.
        'gui.defaultProject.variable': 'minha variavel',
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
        'piboard.flashingFirmware': 'A instalar o firmware do PiCode na placa…',
        'piboard.connected': 'Placa ligada!',
        'piboard.disconnected': 'Placa desligada.',
        'piboard.connectionFailed':
            'Não foi possível ligar à placa. Verifique o cabo e feche outros programas que estejam a usar a porta.',
        'piboard.connectionLost':
            'A ligação à placa caiu. Verifique o cabo e ligue novamente.',
        'piboard.portBusy':
            'Não foi possível abrir a porta: parece que outro programa a está a usar (Arduino IDE, um monitor ' +
            'série…). Feche-o, desligue e ligue a placa de novo, e tente outra vez.',
        'piboard.gestureLost':
            'O navegador bloqueou o pedido de ligação. Clique em "Ligar placa" de novo.',
        'piboard.boardNotResponding':
            'A porta abriu, mas a placa não respondeu. Verifique se o firmware do PiCode está gravado na ' +
            'placa e se o cabo é de dados (não só de carga).',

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

        'uploadMode.control.name': 'Controle',
        'uploadMode.control.wait': 'espere [TIME] ms',
        'uploadMode.control.if': 'se [CONDITION] entao',
        'uploadMode.control.ifElse': 'se [CONDITION] entao',
        'uploadMode.control.repeat': 'repita [TIMES] vezes',
        'uploadMode.control.while': 'enquanto [CONDITION]',
        'uploadMode.control.forever': 'para sempre',
        'uploadMode.input.name': 'Entrada',
        'uploadMode.input.readDigitalPin': 'leitura digital no pino [PIN]',
        'uploadMode.input.readAnalogPin': 'leitura analogica no pino [PIN]',
        'uploadMode.input.setPullup': 'ligar pullup no pino [PIN]',
        'uploadMode.output.name': 'Saída',
        'uploadMode.output.setDigitalPin': 'coloque o pino [PIN] em nivel [STATE]',
        'uploadMode.output.setPwmPin': 'coloque o pino PWM [PIN] em [VALUE]',
        'uploadMode.output.motorControl': 'Acionar motor [MOTOR] no sentido [DIRECAO]',
        'uploadMode.output.motorControlPwm':
            'Acionar motor [MOTOR] no sentido [DIRECAO] com velocidade [VELOCIDADE]',
        'uploadMode.output.motorStop': 'Desligar motor [MOTOR]',
        'uploadMode.sensors.name': 'Sensores',
        'uploadMode.sensors.ultrasonicRead': 'Ultrassonico com disparo [TRIG] e eco [ECHO] em [UNIT]',
        'uploadMode.sensors.ldrRead': 'luminosidade do ldr',
        'uploadMode.sensors.buttonRead': 'botao da placa pressionado',
        'uploadMode.serial.name': 'Serial',
        'uploadMode.serial.print': 'escrever [CONTENT] na porta serial',
        'uploadMode.operators.name': 'Operadores',
        'uploadMode.operators.not': 'nao [OPERAND]',
        'uploadMode.operators.map': 'map [VALUE] de ( [FROM_LOW] a [FROM_HIGH] ) para ( [TO_LOW] a [TO_HIGH] )',
        'uploadMode.actuators.name': 'Atuadores',
        'uploadMode.actuators.playTone': 'tocar pino [PIN] com frequencia de [FREQUENCY] Hz por [DURATION] ms',
        'uploadMode.actuators.playNote': 'tocar pino [PIN] com a nota [NOTE] por [DURATION] ms',
        'uploadMode.actuators.servoMove': 'mover servo no pino [PIN] para [DEGREE]',
        'codeHub.uploadButton.title': 'Compilar e carregar código na placa'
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
        'piboard.flashingFirmware': 'Instalando el firmware de PiCode en la placa…',
        'piboard.connected': '¡Placa conectada!',
        'piboard.disconnected': 'Placa desconectada.',
        'piboard.connectionFailed':
            'No se pudo conectar con la placa. Revisa el cable y cierra otros programas que estén usando el puerto.',
        'piboard.connectionLost':
            'Se perdió la conexión con la placa. Revisa el cable y vuelve a conectar.',
        'piboard.portBusy':
            'No se pudo abrir el puerto: parece que otro programa lo está usando (Arduino IDE, un monitor ' +
            'serie…). Ciérralo, desconecta y vuelve a conectar la placa, e inténtalo de nuevo.',
        'piboard.gestureLost':
            'El navegador bloqueó la solicitud de conexión. Haz clic en "Conectar placa" de nuevo.',
        'piboard.boardNotResponding':
            'El puerto se abrió, pero la placa no respondió. Comprueba que el firmware de PiCode esté ' +
            'grabado en la placa y que el cable sea de datos (no solo de carga).',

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
            'El navegador bloqueó la solicitud de conexión. Haz clic en "Conectar ESP32" de nuevo.',

        'uploadMode.control.name': 'Control',
        'uploadMode.control.wait': 'espera [TIME] ms',
        'uploadMode.control.if': 'si [CONDITION] entonces',
        'uploadMode.control.ifElse': 'si [CONDITION] entonces',
        'uploadMode.control.repeat': 'repite [TIMES] veces',
        'uploadMode.control.while': 'mientras [CONDITION]',
        'uploadMode.control.forever': 'por siempre',
        'uploadMode.input.name': 'Entrada',
        'uploadMode.input.readDigitalPin': 'lectura digital en el pin [PIN]',
        'uploadMode.input.readAnalogPin': 'lectura analógica en el pin [PIN]',
        'uploadMode.input.setPullup': 'activar pullup en el pin [PIN]',
        'uploadMode.output.name': 'Salida',
        'uploadMode.output.setDigitalPin': 'poner el pin [PIN] en [STATE]',
        'uploadMode.output.setPwmPin': 'poner el pin PWM [PIN] en [VALUE]',
        'uploadMode.output.motorControl': 'Activar motor [MOTOR] en sentido [DIRECAO]',
        'uploadMode.output.motorControlPwm': 'Activar motor [MOTOR] en sentido [DIRECAO] a velocidad [VELOCIDADE]',
        'uploadMode.output.motorStop': 'Detener motor [MOTOR]',
        'uploadMode.sensors.name': 'Sensores',
        'uploadMode.sensors.ultrasonicRead': 'Ultrasonido con disparo [TRIG] y eco [ECHO] en [UNIT]',
        'uploadMode.sensors.ldrRead': 'luminosidad del ldr',
        'uploadMode.sensors.buttonRead': 'botón de la placa pulsado',
        'uploadMode.serial.name': 'Serie',
        'uploadMode.serial.print': 'escribir [CONTENT] en el puerto serie',
        'uploadMode.operators.name': 'Operadores',
        'uploadMode.operators.not': 'no [OPERAND]',
        'uploadMode.operators.map': 'map [VALUE] de ( [FROM_LOW] a [FROM_HIGH] ) a ( [TO_LOW] a [TO_HIGH] )',
        'uploadMode.actuators.name': 'Actuadores',
        'uploadMode.actuators.playTone':
            'reproducir pin [PIN] a frecuencia de [FREQUENCY] Hz durante [DURATION] ms',
        'uploadMode.actuators.playNote': 'reproducir pin [PIN] con la nota [NOTE] durante [DURATION] ms',
        'uploadMode.actuators.servoMove': 'mover servo en el pin [PIN] a [DEGREE]',
        'codeHub.uploadButton.title': 'Compilar y cargar código en la placa'
    },
    // O `default` dos blocos do Upload Mode (uploadMode.*) está em português
    // (não em inglês, ao contrário de piboard.*/esp32.*), então sem esta
    // seção 'en' esses blocos ficariam em português mesmo com o app em
    // inglês. Ver src/lib/upload-mode-extension/*.js.
    'en': {
        'uploadMode.control.name': 'Control',
        'uploadMode.control.wait': 'wait [TIME] ms',
        'uploadMode.control.if': 'if [CONDITION] then',
        'uploadMode.control.ifElse': 'if [CONDITION] then',
        'uploadMode.control.repeat': 'repeat [TIMES] times',
        'uploadMode.control.while': 'while [CONDITION]',
        'uploadMode.control.forever': 'forever',
        'uploadMode.input.name': 'Input',
        'uploadMode.input.readDigitalPin': 'digital read on pin [PIN]',
        'uploadMode.input.readAnalogPin': 'analog read on pin [PIN]',
        'uploadMode.input.setPullup': 'enable pullup on pin [PIN]',
        'uploadMode.output.name': 'Output',
        'uploadMode.output.setDigitalPin': 'set pin [PIN] to [STATE]',
        'uploadMode.output.setPwmPin': 'set PWM pin [PIN] to [VALUE]',
        'uploadMode.output.motorControl': 'run motor [MOTOR] [DIRECAO]',
        'uploadMode.output.motorControlPwm': 'run motor [MOTOR] [DIRECAO] at speed [VELOCIDADE]',
        'uploadMode.output.motorStop': 'stop motor [MOTOR]',
        'uploadMode.sensors.name': 'Sensors',
        'uploadMode.sensors.ultrasonicRead': 'ultrasonic with trigger [TRIG] and echo [ECHO] in [UNIT]',
        'uploadMode.sensors.ldrRead': 'LDR brightness',
        'uploadMode.sensors.buttonRead': 'board button pressed',
        'uploadMode.serial.name': 'Serial',
        'uploadMode.serial.print': 'write [CONTENT] to serial port',
        'uploadMode.operators.name': 'Operators',
        'uploadMode.operators.not': 'not [OPERAND]',
        'uploadMode.operators.map': 'map [VALUE] from ( [FROM_LOW] to [FROM_HIGH] ) to ( [TO_LOW] to [TO_HIGH] )',
        'uploadMode.actuators.name': 'Actuators',
        'uploadMode.actuators.playTone': 'play pin [PIN] at frequency [FREQUENCY] Hz for [DURATION] ms',
        'uploadMode.actuators.playNote': 'play pin [PIN] with note [NOTE] for [DURATION] ms',
        'uploadMode.actuators.servoMove': 'move servo on pin [PIN] to [DEGREE]',
        'artbot.move': 'walk [DIR] [STEPS] steps',
        'artbot.turn': 'turn [DIR] [STEPS] steps',
        'artbot.dance': 'dance [DANCE]',
        'artbot.sing': 'sing [SONG]',
        'artbot.home': 'initial position',
        'artbot.isObstacle': 'distance [OP] [DISTANCE] cm',
        'gui.extension.artbot.description': 'Control the Artbot robot.',
        'uploadMode.lists.newListPrompt': 'New list name:',
        'uploadMode.lists.name': 'Lists',
        'uploadMode.lists.create': 'Make a List',
        'uploadMode.lists.contents': 'contents of [LIST]',
        'uploadMode.lists.add': 'add [ITEM] to list [LIST]',
        'uploadMode.lists.delete': 'delete item [INDEX] of [LIST]',
        'uploadMode.lists.deleteAll': 'delete all of [LIST]',
        'uploadMode.lists.insert': 'insert [ITEM] at position [INDEX] of [LIST]',
        'uploadMode.lists.replace': 'replace item [INDEX] of [LIST] with [ITEM]',
        'uploadMode.lists.item': 'item [INDEX] of [LIST]',
        'uploadMode.lists.itemNum': 'position of [ITEM] in [LIST]',
        'uploadMode.lists.length': 'length of [LIST]',
        'uploadMode.lists.contains': '[LIST] contains [ITEM]?',
        'uploadMode.variables.newVarPrompt': 'New variable name:',
        'uploadMode.variables.name': 'Variables',
        'uploadMode.variables.create': 'Make a Variable',
        'uploadMode.variables.set': 'set [VAR] to [VALUE]',
        'uploadMode.variables.change': 'change [VAR] by [DELTA]'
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
