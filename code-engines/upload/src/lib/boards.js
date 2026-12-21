/**
 * As placas que o Upload Mode conhece.
 *
 * Um lugar só pra responder "o que muda de uma placa pra outra": como o
 * código é gerado, como a porta é aberta e como o binário é gravado. Antes
 * disso cada arquivo tinha a sua listinha (`MICROPYTHON_BOARDS` aqui,
 * `BAUD_RATES` ali, `BOARD_LABELS` acolá) e acrescentar uma placa significava
 * caçar todas elas.
 *
 * `family` é o que de fato manda:
 *
 *   'avr'  - Arduino/ATmega328P. Sempre C++, compila no `/compilePiboard` e
 *            grava via STK500 (ver upload-sketch.js). PiBoard, Uno e Nano são
 *            a MESMA placa pro compilador - muda só a foto e o nome.
 *   'esp32'- Fala MicroPython (blocos, e o modo texto quando escolhido) ou
 *            C++ via `/compileEsp32` + esptool (ver upload-esp32-sketch.js).
 */

// Baud de conexão de cada família: 9600 é o Serial.begin() do firmware
// Firmata das placas AVR; 115200 é o REPL do MicroPython no ESP32. (Não
// confundir com o baud de GRAVAÇÃO do STK500, que é outro e vive em
// stk500-constants.js.)
const AVR_BAUD_RATE = 9600;
const ESP32_BAUD_RATE = 115200;

/*
 * PINOS
 *
 * Cada placa expõe o que ela realmente tem, e os menus dos blocos saem daqui
 * (ver lib/upload-mode-extension/active-board.js). Sem isto, o ESP32 mostrava
 * "A0" e "pino 9" - nomes de Arduino que ele não tem, e que o gerador
 * MicroPython traduzia pra um `Pin(A0)` que nem existe.
 */

// ATmega328P (PiBoard, Uno, Nano): D0-D13 + A0-A5, que também servem de
// digital. PWM só nos pinos marcados com ~ na placa.
const AVR_DIGITAL = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13'];
const AVR_ANALOG = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
const AVR_PWM = ['3', '5', '6', '9', '10', '11'];
const AVR_DIGITAL_WITH_ANALOG = [...AVR_DIGITAL, ...AVR_ANALOG];

const AVR_PINS = {
    // Pinos que podem ser acionados (saída digital, PWM, servo, buzzer).
    digitalOut: AVR_DIGITAL_WITH_ANALOG,
    // Pinos que podem ser lidos como digital.
    digitalIn: AVR_DIGITAL,
    analog: AVR_ANALOG,
    pwm: AVR_PWM,
    // Servo/buzzer usam a biblioteca do Arduino e funcionam em qualquer
    // digital, mas o padrão histórico da paleta é só D0-D13.
    actuator: AVR_DIGITAL,
    defaults: {
        digitalOut: '13',
        digitalIn: '2',
        analog: 'A0',
        pwm: '9',
        tone: '8',
        servo: '9',
        trig: '9',
        echo: '8'
    }
};

/*
 * ESP32 DevKit: o conjunto seguro.
 *
 * Fora da lista de propósito:
 *   6-11  - ligados à flash SPI; usar trava a placa.
 *   0, 1  - TX/RX do conversor USB (0 também é o pino de boot).
 *   3     - RX0.
 *   34-39 - existem, mas SÓ LEEM: não têm driver de saída nem pull-up interno,
 *           então entram na leitura (digital e analógica) e ficam fora de
 *           qualquer menu de acionamento.
 * A leitura analógica usa só o ADC1 (32-39): o ADC2 para de funcionar quando
 * o Wi-Fi liga.
 */
/*
 * O NÚMERO DO PINO É O GPIO.
 *
 * No Arduino, "D9" é um nome da placa que só por acaso bate com um pino do
 * chip. No ESP32 não existe essa tradução: 12 é o GPIO 12, e é isso que vai
 * pro código (`Pin(12)`). O "D" na frente é só o que está escrito na placa -
 * a DevKit DOIT serigrafa D12, D13, D14... Então o menu mostra a etiqueta da
 * placa e guarda o número, pra pessoa achar o pino olhando a plaquinha sem
 * que o código gerado mude.
 *
 * Os apelidos entre parênteses são os que a DOIT imprime no lugar do "D":
 * RX2/TX2 na serial 2, e VP/VN nos dois pinos de entrada analógica.
 */
const ESP32_LABELS = {
    16: 'D16 (RX2)',
    17: 'D17 (TX2)',
    36: 'D36 (VP)',
    39: 'D39 (VN)'
};

const esp32Pin = number => ({
    text: ESP32_LABELS[number] || `D${number}`,
    value: number
});

const ESP32_OUTPUT = [
    '2', '4', '5', '12', '13', '14', '15', '16', '17', '18', '19',
    '21', '22', '23', '25', '26', '27', '32', '33'
].map(esp32Pin);
const ESP32_INPUT_ONLY = ['34', '35', '36', '39'].map(esp32Pin);
const ESP32_ANALOG = ['32', '33', '34', '35', '36', '39'].map(esp32Pin);

const ESP32_PINS = {
    digitalOut: ESP32_OUTPUT,
    digitalIn: [...ESP32_OUTPUT, ...ESP32_INPUT_ONLY],
    analog: ESP32_ANALOG,
    // Qualquer pino de saída faz PWM por hardware (LEDC) - não existe a
    // limitação dos "pinos ~" do Arduino.
    pwm: ESP32_OUTPUT,
    actuator: ESP32_OUTPUT,
    defaults: {
        digitalOut: '2',
        digitalIn: '4',
        analog: '34',
        pwm: '13',
        tone: '25',
        servo: '13',
        trig: '5',
        echo: '18'
    }
};

/*
 * RECURSOS DE PLACA
 *
 * Blocos que dependem de hardware soldado na PiBoard (ponte H dos motores,
 * LDR e botão embutidos, em pinos fixos). Numa Uno/Nano/ESP32 pelada eles não
 * existem, então somem da paleta - ver upload-mode-extension/output.js e
 * sensors.js. Quem já tiver esses blocos montados não perde nada: eles
 * continuam registrados no runtime (hideFromPalette), só não são oferecidos.
 */
const PIBOARD_FEATURES = {motors: true, ldr: true, boardButton: true};
const BARE_BOARD_FEATURES = {motors: false, ldr: false, boardButton: false};

const BOARDS = [
    {
        id: 'piboard',
        name: 'PiBoard',
        family: 'avr',
        baudRate: AVR_BAUD_RATE,
        pins: AVR_PINS,
        features: PIBOARD_FEATURES
    },
    {
        id: 'arduino-uno',
        name: 'Arduino Uno',
        family: 'avr',
        baudRate: AVR_BAUD_RATE,
        pins: AVR_PINS,
        features: BARE_BOARD_FEATURES
    },
    {
        id: 'arduino-nano',
        name: 'Arduino Nano',
        family: 'avr',
        // Nano com bootloader ANTIGO grava a 57600, não a 115200 do
        // stk500-constants.js. Se aparecer "not in sync" só no Nano, é isso.
        baudRate: AVR_BAUD_RATE,
        // O Nano tem A6/A7 de verdade, mas eles só leem analógico e confundem
        // quem troca de placa - a paleta fica igual à do Uno, por decisão.
        pins: AVR_PINS,
        features: BARE_BOARD_FEATURES
    },
    {
        id: 'esp32',
        name: 'ESP32',
        family: 'esp32',
        baudRate: ESP32_BAUD_RATE,
        pins: ESP32_PINS,
        features: BARE_BOARD_FEATURES
    }
];

const BOARDS_BY_ID = BOARDS.reduce((acc, board) => {
    acc[board.id] = board;
    return acc;
}, {});

/**
 * @param {?string} boardId - id da placa escolhida (ver reducers/selected-board.js).
 * @returns {?object} a placa, ou `null` se o id não for de nenhuma conhecida.
 */
const getBoard = boardId => BOARDS_BY_ID[boardId] || null;

/**
 * @param {?string} boardId - id da placa escolhida.
 * @returns {string} nome pra mostrar na interface (o próprio id, se for uma
 *   placa desconhecida - melhor do que uma lacuna).
 */
const getBoardName = boardId => {
    const board = getBoard(boardId);
    return board ? board.name : (boardId || '');
};

/**
 * @param {?string} boardId - id da placa escolhida.
 * @returns {boolean} `true` se os blocos dessa placa viram MicroPython.
 */
const isMicroPythonBoard = boardId => {
    const board = getBoard(boardId);
    return Boolean(board) && board.family === 'esp32';
};

/**
 * @param {?string} boardId - id da placa escolhida.
 * @returns {number} baud pra abrir a porta dessa placa.
 */
const getBoardBaudRate = boardId => {
    const board = getBoard(boardId);
    return board ? board.baudRate : AVR_BAUD_RATE;
};

// Sem placa escolhida ainda, a paleta mostra o conjunto completo (o da
// PiBoard) - é o que ela sempre mostrou antes de existir escolha de placa.
const DEFAULT_BOARD_ID = 'piboard';

/**
 * Pinos e recursos da placa, pros menus e pra visibilidade dos blocos.
 * @param {?string} boardId - id da placa escolhida, ou null.
 * @returns {{pins: object, features: object}} perfil da placa (o da PiBoard
 *   quando não há escolha).
 */
const getBoardProfile = boardId => getBoard(boardId) || BOARDS_BY_ID[DEFAULT_BOARD_ID];

export {
    BOARDS,
    DEFAULT_BOARD_ID,
    getBoard,
    getBoardName,
    getBoardBaudRate,
    getBoardProfile,
    isMicroPythonBoard
};
