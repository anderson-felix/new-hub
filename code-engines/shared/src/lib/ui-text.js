import {LANGUAGE_KEY} from './detect-locale';

/**
 * Texts written directly in the code, outside the react-intl messages. The Portuguese text is the key.
 * Messages with an id belong in `picode-translations`.
 */
const english = {
    // Vision Lab
    'Classificador de Espécies': 'Species Classifier',
    'Classificador de Libras': 'Libras (Sign Language) Classifier',
    'Trocar modelo': 'Change model',
    'Carregar modelo': 'Load model',
    'quando receber classe [CLASS] executar': 'when class [CLASS] is received run',
    'classe [CLASS] detectada': 'class [CLASS] detected',
    'classe identificada': 'identified class',
    'porcentagem de [CLASS]': 'percentage of [CLASS]',
    'abrir janela de reconhecimento': 'open recognition window',
    'fechar janela de reconhecimento': 'close recognition window',
    'quando [CLASS] for identificado': 'when [CLASS] is identified',
    '[CLASS] foi identificado?': '[CLASS] was identified?',
    'confiança de [CLASS]': 'confidence of [CLASS]',
    'ESCOLHA SEU MODELO': 'CHOOSE YOUR MODEL',
    'Modelos Padrão': 'Default Models',
    'Carregar do Computador': 'Upload from Computer',
    'Arquivos .json / .bin': '.json / .bin files',
    'Carregando...': 'Loading...',
    'Em Uso': 'In Use',
    'Selecionar': 'Select',
    '← Voltar aos modelos': '← Back to models',
    'Carregar': 'Load',
    'Erro ao carregar "{0}".': 'Error loading "{0}".',
    'Selecione o model.json e o weights.bin.': 'Select the model.json and weights.bin files.',
    'Modelo carregado! {0} classes.': 'Model loaded! {0} classes.',
    'Erro ao carregar. Verifique os arquivos selecionados.': 'Error loading. Check the selected files.',
    'Câmera IA': 'AI Camera',
    'Câmera': 'Camera',
    'Arquivo': 'File',
    'Minimizar': 'Minimize',
    'Expandir': 'Expand',
    'Fechar Vídeo': 'Close Video',
    'Desligar câmera': 'Turn off camera',
    'Ligando...': 'Starting...',
    '↺ Trocar imagem': '↺ Change image',
    'Escolher Imagem': 'Choose Image',
    'Erro na inferência': 'Inference error',
    'Aguardando vídeo...': 'Waiting for video...',
    'Envie uma imagem...': 'Upload an image...',
    'Erro ao acessar câmera': 'Error accessing camera',

    // Dialogs
    'Adicionar entrada': 'Add an input',
    'número': 'number',
    'texto': 'text',
    'booleana': 'boolean',
    'Adicionar rótulo': 'Add a label',
    ' rótulo': ' label',
    'Numérico': 'Numeric',
    'Texto': 'Text',
    'Cancelar': 'Cancel',
    'Criar': 'Create',
    'Fechar': 'Close',
    'Não foi possível preparar a placa': 'The board could not be prepared',

    // Block menus
    'e': 'and',
    'ou': 'or',
    'verdadeiro': 'true',
    'falso': 'false',
    'alto': 'high',
    'baixo': 'low',
    'A e B': 'A and B',
    'pol': 'in',
    'Olá': 'Hello',
    'C (Dó)': 'C',
    'C# (Dó#)': 'C#',
    'D (Ré)': 'D',
    'D# (Ré#)': 'D#',
    'E (Mi)': 'E',
    'F (Fá)': 'F',
    'F# (Fá#)': 'F#',
    'G (Sol)': 'G',
    'G# (Sol#)': 'G#',
    'A (Lá)': 'A',
    'A# (Lá#)': 'A#',
    'B (Si)': 'B',
    'frente': 'forward',
    'trás': 'backward',
    'esquerda': 'left',
    'direita': 'right',
    'sentar': 'sit',
    'levantar': 'stand up',
    'equilibrar': 'balance',
    'Moonwalker para a esquerda': 'Moonwalk to the left',
    'Moonwalker para a direita': 'Moonwalk to the right',
    'Passo cruzado para a esquerda': 'Cross step to the left',
    'Passo cruzado para a direita': 'Cross step to the right',
    'fofinho': 'cuddly',
    'surpresa': 'surprise',
    'botao pressionado': 'button pressed',
    'modo 1': 'mode 1',
    'modo 2': 'mode 2',
    'modo 3': 'mode 3',
    'dormindo': 'sleeping',
    'pum 1': 'fart 1',
    'pum 2': 'fart 2',
    'pum 3': 'fart 3',
    'feliz': 'happy',
    'feliz curto': 'short happy',
    'super feliz': 'super happy',
    'triste': 'sad',
    'confuso': 'confused',
    'desconectado': 'disconnected',
    'parabens': 'happy birthday',

    // Board and upload
    'Segure o botão BOOT da placa enquanto a gravação começa e solte depois de alguns segundos.':
        'Hold the BOOT button on the board while the upload starts and release it after a few seconds.',
    'Se repetir, troque o cabo USB (alguns são só de carga) ou a porta — de preferência sem hub.':
        'If it happens again, change the USB cable (some only charge) or the port, preferably without a hub.',
    'Se repetir, troque o cabo USB (alguns são só de carga) ou a porta - de preferência sem hub.':
        'If it happens again, change the USB cable (some only charge) or the port, preferably without a hub.',
    'A gravação foi interrompida no meio: a placa parou de responder do jeito esperado. {0}{1}':
        'The upload was interrupted: the board stopped responding as expected. {0}{1}',
    'Isso costuma ser a placa reiniciando sozinha (alimentação fraca) ou ruído no cabo. ':
        'This is usually the board restarting by itself (weak power) or noise in the cable. ',
    'A placa não entrou em modo de gravação. {0} {1}{2}': 'The board did not enter upload mode. {0} {1}{2}',
    'Feche também qualquer programa que esteja usando a porta (Arduino IDE, monitor serial). ':
        'Also close any program that is using the port (Arduino IDE, serial monitor). ',
    'A placa não respondeu ao pedido de gravação. {0}': 'The board did not respond to the upload request. {0}',
    'A placa demorou demais pra responder. {0} {1}': 'The board took too long to respond. {0} {1}',
    'comando recusado pela placa: {0}': 'command rejected by the board: {0}',
    'A placa não está conectada.': 'The board is not connected.',
    'A placa não está conectada. Clique no botão "Conectar" primeiro.':
        'The board is not connected. Click the "Connect" button first.',
    'O ESP32 não está conectado. Clique no botão "Conectar" primeiro.':
        'The ESP32 is not connected. Click the "Connect" button first.',
    'Falha ao escrever na porta serial: {0}': 'Failed to write to the serial port: {0}',
    'Servidor Offline ou Erro de Conexão': 'Server Offline or Connection Error',
    'Erro no Servidor de Compilação, tente novamente mais tarde.': 'Build server error, please try again later.',
    'Erro HTTP: {0}': 'HTTP error: {0}',
    'Erro desconhecido na compilação.': 'Unknown build error.',
    'Função obrigatória "{0}()" não foi encontrada no código.':
        'The required function "{0}()" was not found in the code.',
    'A placa não está com o MicroPython instalado e o firmware não foi encontrado para gravá-lo automaticamente. Coloque o arquivo .bin do MicroPython em "static/firmware/esp32-micropython.bin" (ou aponte MICROPYTHON_FIRMWARE_URL para ele).':
        'MicroPython is not installed on the board and the firmware was not found to install it automatically. Place the MicroPython .bin file in "static/firmware/esp32-micropython.bin" (or point MICROPYTHON_FIRMWARE_URL to it).',
    'O arquivo de firmware do MicroPython não foi encontrado em "static/firmware/esp32-micropython.bin" (ou MICROPYTHON_FIRMWARE_URL).':
        'The MicroPython firmware file was not found in "static/firmware/esp32-micropython.bin" (or MICROPYTHON_FIRMWARE_URL).',
    'O MicroPython foi gravado, mas a placa não respondeu após reiniciar.':
        'MicroPython was installed, but the board did not respond after restarting.',
    'Erro de sintaxe': 'Syntax error',
    'Erro de sintaxe.': 'Syntax error.',
    'Código inválido.': 'Invalid code.',
    'Timeout aguardando resposta do dispositivo ({0}ms)': 'Timeout waiting for the device to respond ({0}ms)',
    'FALHA DE SINCRONIZAÇÃO: A placa não respondeu.': 'SYNC FAILED: The board did not respond.',
    'Web Serial API não suportada neste navegador.': 'This browser does not support the Web Serial API.',
    'Código vazio!': 'The code is empty!',
    'Erro de compilação: {0}': 'Build error: {0}',
    'Erro de compilação (linha {0}): {1}': 'Build error (line {0}): {1}',
    'Erro de compilação. Veja o console do navegador para o log completo.':
        'Build error. See the browser console for the full log.',
    'Erro ao rodar na placa{0}: {1}: {2}': 'Error running on the board{0}: {1}: {2}',
    'Cabo USB desconectado ou placa perdida!': 'USB cable disconnected or board lost!',
    'Acesso à porta negado. Feche outros programas (Arduino IDE, monitor serial...).':
        'Access to the port was denied. Close other programs (Arduino IDE, serial monitor...).',
    'Placa não encontrada. Reconecte o USB.': 'Board not found. Reconnect the USB cable.',
    'Erro ao abrir a porta USB. Tente novamente.': 'Error opening the USB port. Try again.',
    'Erro de sistema desconhecido. Desconecte e reconecte o cabo USB.':
        'Unknown system error. Unplug and reconnect the USB cable.',
    'Nenhum alvo com blocos disponível para gerar código.': 'No target with blocks available to generate code.',
    'String não fechada nesta linha.': 'Unclosed string on this line.',
    'Comentário de bloco "/*" não fechado com "*/".': 'Block comment "/*" is not closed with "*/".',
    'String de aspas triplas ({0}) não fechada.': 'Triple-quoted string ({0}) is not closed.',
    '"{0}" nunca foi fechado com "{1}".': '"{0}" was never closed with "{1}".'
};

const isEnglish = () => {
    try {
        return localStorage.getItem(LANGUAGE_KEY) === 'en';
    } catch (e) {
        return false;
    }
};

/**
 * @param {string} text Portuguese text, with `{0}`, `{1}`... where the extra arguments go.
 * @param {...*} args Values for the placeholders.
 * @returns {string} The text in the editor language.
 */
const uiText = (text, ...args) => {
    const translated = isEnglish() && Object.prototype.hasOwnProperty.call(english, text) ? english[text] : text;
    return args.length ? translated.replace(/\{(\d+)\}/g, (match, index) => String(args[index])) : translated;
};

export default uiText;
