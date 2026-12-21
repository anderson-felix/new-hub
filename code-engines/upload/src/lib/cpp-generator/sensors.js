/**
 * Tradução C++ dos blocos de sensores (uploadSensors).
 */
import {cppGenerator} from './core';

const GET_DISTANCE_CM = [
    'long get_distance_cm(int trig, int echo) {',
    '  pinMode(trig, OUTPUT);',
    '  pinMode(echo, INPUT);',
    '  digitalWrite(trig, LOW);',
    '  delayMicroseconds(2);',
    '  digitalWrite(trig, HIGH);',
    '  delayMicroseconds(10);',
    '  digitalWrite(trig, LOW);',
    '  long duration = pulseIn(echo, HIGH);',
    '  return duration * 0.034 / 2;',
    '}'
].join('\n');

cppGenerator.forBlock.uploadSensors_board_ultrasonic_read = (block, generator) => {
    const trig = generator.getFieldValue(block, 'TRIG', '9');
    const echo = generator.getFieldValue(block, 'ECHO', '8');
    const unit = generator.getFieldValue(block, 'UNIT', 'CM');
    generator.definitions_.func_get_distance_cm = GET_DISTANCE_CM;
    const cmCall = `get_distance_cm(${trig}, ${echo})`;
    return unit === 'IN' ? `(${cmCall} / 2.54)` : cmCall;
};

// Pino fixo (A5), conforme a definição do bloco (não expõe argumento PIN).
cppGenerator.forBlock.uploadSensors_board_ldr_read = () => 'analogRead(A5)';

// Pino fixo (2), conforme a definição do bloco (não expõe argumento PIN).
cppGenerator.forBlock.uploadSensors_board_button_read = (block, generator) => {
    generator.definitions_.setup_pin_2 = 'pinMode(2, INPUT);';
    return '(digitalRead(2) == LOW)';
};
