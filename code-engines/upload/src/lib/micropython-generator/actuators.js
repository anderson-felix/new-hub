/**
 * Tradução MicroPython dos blocos de atuadores: servo e buzzer
 * (uploadActuators). MicroPython não tem uma classe Servo/tone() prontas
 * como o Arduino, então os dois viram PWM com um helper cada.
 */
import {microPythonGenerator} from './core';

const IMPORT_MACHINE = 'from machine import Pin, PWM';

const SERVO_WRITE = [
    'def servo_write(pwm, angle):',
    '    duty = int(26 + (angle / 180) * (128 - 26))',
    '    pwm.duty(duty)'
].join('\n');

microPythonGenerator.forBlock.uploadActuators_board_servo_move = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '9');
    const degree = generator.valueToCode(block, 'DEGREE', '90');
    generator.definitions_.import_machine = IMPORT_MACHINE;
    generator.definitions_[`setup_pin_${pin}`] = `pin_${pin} = PWM(Pin(${pin}), freq=50)`;
    generator.definitions_.func_servo_write = SERVO_WRITE;
    return `servo_write(pin_${pin}, ${degree})\n`;
};

const PLAY_TONE = [
    'def play_tone(pin_num, freq, duration_ms):',
    '    buzzer = PWM(Pin(pin_num), freq=int(freq), duty=512)',
    '    time.sleep_ms(duration_ms)',
    '    buzzer.deinit()'
].join('\n');

microPythonGenerator.forBlock.uploadActuators_board_play_note = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '8');
    const note = generator.getFieldValue(block, 'NOTE', '440');
    const duration = generator.valueToCode(block, 'DURATION', '500');
    generator.definitions_.import_time = 'import time';
    generator.definitions_.import_machine = IMPORT_MACHINE;
    generator.definitions_.func_play_tone = PLAY_TONE;
    return `play_tone(${pin}, ${note}, ${duration})\n`;
};

microPythonGenerator.forBlock.uploadActuators_play_tone_block = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '8');
    const freq = generator.valueToCode(block, 'FREQUENCY', '440');
    const duration = generator.valueToCode(block, 'DURATION', '500');
    generator.definitions_.import_time = 'import time';
    generator.definitions_.import_machine = IMPORT_MACHINE;
    generator.definitions_.func_play_tone = PLAY_TONE;
    return `play_tone(${pin}, ${freq}, ${duration})\n`;
};
