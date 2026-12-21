/**
 * Tradução MicroPython dos blocos de sensores (uploadSensors). MicroPython
 * não tem `pulseIn` como o Arduino, então o sensor ultrassônico precisa de um
 * helper cronometrando os pulsos com `time.ticks_us`/`time.ticks_diff`.
 */
import {microPythonGenerator} from './core';

const IMPORT_MACHINE = 'from machine import Pin, ADC';

const GET_DISTANCE_CM = [
    'def get_distance_cm(trig_pin, echo_pin):',
    '    trig = Pin(trig_pin, Pin.OUT)',
    '    echo = Pin(echo_pin, Pin.IN)',
    '    trig.value(0)',
    '    time.sleep_us(2)',
    '    trig.value(1)',
    '    time.sleep_us(10)',
    '    trig.value(0)',
    '    while echo.value() == 0:',
    '        pass',
    '    start = time.ticks_us()',
    '    while echo.value() == 1:',
    '        pass',
    '    return time.ticks_diff(time.ticks_us(), start) * 0.0343 / 2'
].join('\n');

microPythonGenerator.forBlock.uploadSensors_board_ultrasonic_read = (block, generator) => {
    const trig = generator.getFieldValue(block, 'TRIG', '9');
    const echo = generator.getFieldValue(block, 'ECHO', '8');
    const unit = generator.getFieldValue(block, 'UNIT', 'CM');
    generator.definitions_.import_time = 'import time';
    generator.definitions_.import_machine = IMPORT_MACHINE;
    generator.definitions_.func_get_distance_cm = GET_DISTANCE_CM;
    const cmCall = `get_distance_cm(${trig}, ${echo})`;
    return unit === 'IN' ? `(${cmCall} / 2.54)` : cmCall;
};

// Sem argumento PIN no bloco; usa um pino ADC-capaz do ESP32 (GPIO34) já que
// a nomeação "A5" do Arduino não existe na placa.
microPythonGenerator.forBlock.uploadSensors_board_ldr_read = (block, generator) => {
    generator.definitions_.import_machine = IMPORT_MACHINE;
    return 'ADC(Pin(34)).read()';
};

// Sem argumento PIN no bloco; mesmo pino fixo (2) do cpp-generator.
microPythonGenerator.forBlock.uploadSensors_board_button_read = (block, generator) => {
    generator.definitions_.import_machine = IMPORT_MACHINE;
    generator.definitions_.setup_pin_2 = 'pin_2 = Pin(2, Pin.IN)';
    return '(pin_2.value() == 0)';
};
