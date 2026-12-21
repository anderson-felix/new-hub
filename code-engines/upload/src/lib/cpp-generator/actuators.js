/**
 * Tradução C++ dos blocos de atuadores: servo e buzzer (uploadActuators).
 */
import {cppGenerator} from './core';

cppGenerator.forBlock.uploadActuators_board_servo_move = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '9');
    const degree = generator.valueToCode(block, 'DEGREE', '90');
    generator.definitions_.include_servo = '#include <Servo.h>';
    generator.definitions_[`var_servo_${pin}`] = `Servo servo_${pin};`;
    generator.definitions_[`setup_servo_${pin}`] = `servo_${pin}.attach(${pin});`;
    return `servo_${pin}.write(${degree});\n`;
};

cppGenerator.forBlock.uploadActuators_board_play_note = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '8');
    const note = generator.getFieldValue(block, 'NOTE', '440');
    const duration = generator.valueToCode(block, 'DURATION', '500');
    generator.definitions_[`setup_pin_${pin}`] = `pinMode(${pin}, OUTPUT);`;
    return `tone(${pin}, ${note}, ${duration});\n`;
};

cppGenerator.forBlock.uploadActuators_play_tone_block = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '8');
    const freq = generator.valueToCode(block, 'FREQUENCY', '440');
    const duration = generator.valueToCode(block, 'DURATION', '500');
    generator.definitions_[`setup_pin_${pin}`] = `pinMode(${pin}, OUTPUT);`;
    return `tone(${pin}, ${freq}, ${duration});\n`;
};
