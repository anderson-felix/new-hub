/**
 * Bibliotecas Arduino/C++ já pré-instaladas globalmente no backend de
 * compilação (ver `arduino-lib.dependencies` e o .zip da Otto em
 * hub-code-compiler/src/main/resources/application.properties +
 * CompileService#installDependencies) - disponíveis em toda compilação
 * (AVR/PiBoard e ESP32) sem o usuário precisar anexar `.zip` nenhum pelo
 * modal de bibliotecas.
 *
 * Lista pensada pro público educacional do PiCode (robótica/eletrônica
 * básica em sala de aula) - sensores e atuadores comuns num kit de
 * robótica, não bibliotecas avançadas de IoT/parsing/protocolo.
 *
 * Como já estão instaladas, "escolher" uma aqui não manda arquivo nenhum pro
 * backend - só insere a linha `#include` certa no topo do código (ver
 * text-code-editor.jsx#handleUsePopularLibrary), poupando o aluno de saber
 * de cor o nome exato do header.
 *
 * IMPORTANTE: se adicionar/remover uma biblioteca aqui, espelhe a mudança em
 * `arduino-lib.dependencies` (ou nos .zip de EXTRA_ZIP_LIBRARIES) no
 * backend - as duas listas precisam bater. Adafruit_BusIO e
 * Adafruit-GFX-Library também são instaladas no backend (dependências do
 * Adafruit_SSD1306 abaixo), mas não entram aqui por não terem uso direto.
 */
export const POPULAR_LIBRARIES = [
    {
        id: 'otto',
        name: 'Otto DIY',
        header: 'Otto.h',
        description: 'Controla o robô Otto (andar, dançar, sons, expressões)'
    },
    {
        id: 'servo',
        name: 'Servo',
        header: 'Servo.h',
        description: 'Controla motores servo (girar até um ângulo)'
    },
    {
        id: 'ultrasonic',
        name: 'NewPing',
        header: 'NewPing.h',
        description: 'Sensor ultrassônico: mede distância até um obstáculo'
    },
    {
        id: 'dht',
        name: 'DHT sensor library',
        header: 'DHT.h',
        description: 'Sensor de temperatura e umidade do ar'
    },
    {
        id: 'neopixel',
        name: 'Adafruit NeoPixel',
        header: 'Adafruit_NeoPixel.h',
        description: 'Fita ou anel de LEDs coloridos (RGB)'
    },
    {
        id: 'lcd-i2c',
        name: 'LiquidCrystal I2C',
        header: 'LiquidCrystal_I2C.h',
        description: 'Mostra texto numa telinha LCD 16x2 ou 20x4'
    },
    {
        id: 'oled',
        name: 'Adafruit SSD1306',
        header: 'Adafruit_SSD1306.h',
        description: 'Mostra texto e desenhos numa telinha OLED'
    },
    {
        id: 'rfid',
        name: 'MFRC522',
        header: 'MFRC522.h',
        description: 'Leitor de cartão ou tag RFID por aproximação'
    }
];
