/**
 * Tradução C++ dos blocos de E/S digital/analógica/PWM (uploadInput,
 * uploadOutput) e dos motores em ponte H (mesmo mapeamento de pinos do
 * gerador de referência do hub-web: Motor A -> pinos 5/10, Motor B -> 9/6).
 */
import {cppGenerator} from './core';

// --- ENTRADA (uploadInput) ---

cppGenerator.forBlock.uploadInput_board_read_digital_pin = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '2');
    generator.definitions_[`setup_pin_${pin}`] = `pinMode(${pin}, INPUT);`;
    return `digitalRead(${pin})`;
};

cppGenerator.forBlock.uploadInput_board_read_analog_pin = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', 'A0');
    return `analogRead(${pin})`;
};

cppGenerator.forBlock.uploadInput_board_set_pullup = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '2');
    generator.definitions_[`setup_pin_${pin}`] = `pinMode(${pin}, INPUT_PULLUP);`;
    return '';
};

// --- SAÍDA (uploadOutput) ---

cppGenerator.forBlock.uploadOutput_set_digital_pin_pt = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '13');
    const state = generator.getFieldValue(block, 'STATE', 'HIGH');
    generator.definitions_[`setup_pin_${pin}`] = `pinMode(${pin}, OUTPUT);`;
    return `digitalWrite(${pin}, ${state});\n`;
};

cppGenerator.forBlock.uploadOutput_set_pwm_pin_pt = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '9');
    const value = generator.valueToCode(block, 'VALUE', '128');
    generator.definitions_[`setup_pin_${pin}`] = `pinMode(${pin}, OUTPUT);`;
    return `analogWrite(${pin}, ${value});\n`;
};

// --- MOTORES (ponte H, ex.: L298N) ---

const MOTOR_PINS = {
    MOTOR_A: {pin1: '5', pin2: '10'},
    MOTOR_B: {pin1: '9', pin2: '6'}
};

// Registra pinMode(OUTPUT) para os dois pinos de um motor.
const registerMotorPins = (generator, pins) => {
    generator.definitions_[`setup_pin_${pins.pin1}`] = `pinMode(${pins.pin1}, OUTPUT);`;
    generator.definitions_[`setup_pin_${pins.pin2}`] = `pinMode(${pins.pin2}, OUTPUT);`;
};

cppGenerator.forBlock.uploadOutput_motor_control = (block, generator) => {
    const pins = MOTOR_PINS[generator.getFieldValue(block, 'MOTOR', 'MOTOR_A')];
    if (!pins) return '';
    registerMotorPins(generator, pins);
    const direcao = generator.getFieldValue(block, 'DIRECAO', 'HORARIO');
    return direcao === 'HORARIO' ?
        `digitalWrite(${pins.pin1}, HIGH);\ndigitalWrite(${pins.pin2}, LOW);\n` :
        `digitalWrite(${pins.pin1}, LOW);\ndigitalWrite(${pins.pin2}, HIGH);\n`;
};

cppGenerator.forBlock.uploadOutput_motor_control_pwm = (block, generator) => {
    const pins = MOTOR_PINS[generator.getFieldValue(block, 'MOTOR', 'MOTOR_A')];
    if (!pins) return '';
    registerMotorPins(generator, pins);
    const direcao = generator.getFieldValue(block, 'DIRECAO', 'HORARIO');
    const velocidade = generator.valueToCode(block, 'VELOCIDADE', '0');
    return direcao === 'HORARIO' ?
        `analogWrite(${pins.pin1}, ${velocidade});\ndigitalWrite(${pins.pin2}, LOW);\n` :
        `digitalWrite(${pins.pin1}, LOW);\nanalogWrite(${pins.pin2}, ${velocidade});\n`;
};

cppGenerator.forBlock.uploadOutput_motor_stop_ab = (block, generator) => {
    const motor = generator.getFieldValue(block, 'MOTOR', 'MOTOR_AB');
    let code = '';
    if (motor === 'MOTOR_A' || motor === 'MOTOR_AB') {
        registerMotorPins(generator, MOTOR_PINS.MOTOR_A);
        code += `digitalWrite(${MOTOR_PINS.MOTOR_A.pin1}, LOW);\ndigitalWrite(${MOTOR_PINS.MOTOR_A.pin2}, LOW);\n`;
    }
    if (motor === 'MOTOR_B' || motor === 'MOTOR_AB') {
        registerMotorPins(generator, MOTOR_PINS.MOTOR_B);
        code += `digitalWrite(${MOTOR_PINS.MOTOR_B.pin1}, LOW);\ndigitalWrite(${MOTOR_PINS.MOTOR_B.pin2}, LOW);\n`;
    }
    return code;
};
