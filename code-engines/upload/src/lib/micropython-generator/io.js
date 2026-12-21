/**
 * Tradução MicroPython dos blocos de E/S digital/analógica/PWM (uploadInput,
 * uploadOutput) e dos motores em ponte H. Mesmo mapeamento de pinos do
 * cpp-generator (Motor A -> pinos 5/10, Motor B -> 9/6) — números de pino são
 * usados como vêm do bloco, sem conversão para GPIOs reais do ESP32.
 */
import {microPythonGenerator} from './core';

const IMPORT_MACHINE = 'from machine import Pin, PWM, ADC';

const pinVar = pin => `pin_${pin}`;

/*
 * ESCALA DO PWM
 *
 * Os blocos falam na escala do Arduino: 0-255, que é o que o `analogWrite()`
 * espera e o que está no valor padrão do bloco (128 = metade). O PWM do ESP32
 * em MicroPython usa `duty()` de 0-1023, então mandar o número cru daria ~12%
 * de potência onde a pessoa pediu 50%.
 *
 * A conversão é uma função no script gerado, não uma conta aqui, porque o
 * valor do bloco pode ser uma variável ou uma expressão inteira - só dá pra
 * saber quanto é na hora que o código roda na placa.
 */
const DUTY_HELPER_NAME = '_duty';
const DUTY_HELPER = `def ${DUTY_HELPER_NAME}(valor):
    # 0-255 (escala dos blocos, igual à do Arduino) -> 0-1023 (duty do ESP32)
    v = int(valor)
    if v < 0:
        v = 0
    elif v > 255:
        v = 255
    return v * 1023 // 255`;

// Envolve a expressão de velocidade/intensidade na conversão, registrando a
// função auxiliar no topo do script (uma vez só).
const toDuty = (generator, expression) => {
    generator.definitions_.helper_duty = DUTY_HELPER;
    return `${DUTY_HELPER_NAME}(${expression})`;
};

// --- ENTRADA (uploadInput) ---

microPythonGenerator.forBlock.uploadInput_board_read_digital_pin = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '2');
    generator.definitions_.import_machine = IMPORT_MACHINE;
    generator.definitions_[`setup_pin_${pin}`] = `${pinVar(pin)} = Pin(${pin}, Pin.IN)`;
    return `${pinVar(pin)}.value()`;
};

microPythonGenerator.forBlock.uploadInput_board_read_analog_pin = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', 'A0');
    generator.definitions_.import_machine = IMPORT_MACHINE;
    return `ADC(Pin(${pin})).read()`;
};

microPythonGenerator.forBlock.uploadInput_board_set_pullup = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '2');
    generator.definitions_.import_machine = IMPORT_MACHINE;
    generator.definitions_[`setup_pin_${pin}`] = `${pinVar(pin)} = Pin(${pin}, Pin.IN, Pin.PULL_UP)`;
    return '';
};

// --- SAÍDA (uploadOutput) ---

microPythonGenerator.forBlock.uploadOutput_set_digital_pin_pt = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '13');
    const state = generator.getFieldValue(block, 'STATE', 'HIGH') === 'HIGH' ? '1' : '0';
    generator.definitions_.import_machine = IMPORT_MACHINE;
    generator.definitions_[`setup_pin_${pin}`] = `${pinVar(pin)} = Pin(${pin}, Pin.OUT)`;
    return `${pinVar(pin)}.value(${state})\n`;
};

microPythonGenerator.forBlock.uploadOutput_set_pwm_pin_pt = (block, generator) => {
    const pin = generator.getFieldValue(block, 'PIN', '9');
    const value = generator.valueToCode(block, 'VALUE', '128');
    generator.definitions_.import_machine = IMPORT_MACHINE;
    generator.definitions_[`setup_pin_${pin}`] = `${pinVar(pin)} = PWM(Pin(${pin}))`;
    return `${pinVar(pin)}.duty(${toDuty(generator, value)})\n`;
};

// --- MOTORES (ponte H, ex.: L298N) ---

const MOTOR_PINS = {
    MOTOR_A: {pin1: '5', pin2: '10'},
    MOTOR_B: {pin1: '9', pin2: '6'}
};

// Registra a criação dos dois Pins de saída de um motor.
const registerMotorPins = (generator, pins) => {
    generator.definitions_.import_machine = IMPORT_MACHINE;
    generator.definitions_[`setup_pin_${pins.pin1}`] = `${pinVar(pins.pin1)} = Pin(${pins.pin1}, Pin.OUT)`;
    generator.definitions_[`setup_pin_${pins.pin2}`] = `${pinVar(pins.pin2)} = Pin(${pins.pin2}, Pin.OUT)`;
};

microPythonGenerator.forBlock.uploadOutput_motor_control = (block, generator) => {
    const pins = MOTOR_PINS[generator.getFieldValue(block, 'MOTOR', 'MOTOR_A')];
    if (!pins) return '';
    registerMotorPins(generator, pins);
    const direcao = generator.getFieldValue(block, 'DIRECAO', 'HORARIO');
    return direcao === 'HORARIO' ?
        `${pinVar(pins.pin1)}.value(1)\n${pinVar(pins.pin2)}.value(0)\n` :
        `${pinVar(pins.pin1)}.value(0)\n${pinVar(pins.pin2)}.value(1)\n`;
};

microPythonGenerator.forBlock.uploadOutput_motor_control_pwm = (block, generator) => {
    const motor = generator.getFieldValue(block, 'MOTOR', 'MOTOR_A');
    const pins = MOTOR_PINS[motor];
    if (!pins) return '';
    // PWM precisa de pinos distintos dos usados como Pin digital simples;
    // aqui os dois pinos do motor viram PWM para poder inverter a direção.
    generator.definitions_.import_machine = IMPORT_MACHINE;
    generator.definitions_[`setup_pin_${pins.pin1}`] = `${pinVar(pins.pin1)} = PWM(Pin(${pins.pin1}))`;
    generator.definitions_[`setup_pin_${pins.pin2}`] = `${pinVar(pins.pin2)} = PWM(Pin(${pins.pin2}))`;
    const direcao = generator.getFieldValue(block, 'DIRECAO', 'HORARIO');
    const velocidade = toDuty(generator, generator.valueToCode(block, 'VELOCIDADE', '0'));
    return direcao === 'HORARIO' ?
        `${pinVar(pins.pin1)}.duty(${velocidade})\n${pinVar(pins.pin2)}.duty(0)\n` :
        `${pinVar(pins.pin1)}.duty(0)\n${pinVar(pins.pin2)}.duty(${velocidade})\n`;
};

microPythonGenerator.forBlock.uploadOutput_motor_stop_ab = (block, generator) => {
    const motor = generator.getFieldValue(block, 'MOTOR', 'MOTOR_AB');
    let code = '';
    if (motor === 'MOTOR_A' || motor === 'MOTOR_AB') {
        registerMotorPins(generator, MOTOR_PINS.MOTOR_A);
        code += `${pinVar(MOTOR_PINS.MOTOR_A.pin1)}.value(0)\n${pinVar(MOTOR_PINS.MOTOR_A.pin2)}.value(0)\n`;
    }
    if (motor === 'MOTOR_B' || motor === 'MOTOR_AB') {
        registerMotorPins(generator, MOTOR_PINS.MOTOR_B);
        code += `${pinVar(MOTOR_PINS.MOTOR_B.pin1)}.value(0)\n${pinVar(MOTOR_PINS.MOTOR_B.pin2)}.value(0)\n`;
    }
    return code;
};
