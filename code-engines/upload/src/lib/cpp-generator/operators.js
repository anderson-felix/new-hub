/**
 * Tradução C++ dos blocos numéricos/lógicos (uploadOperators) e dos blocos
 * "sombra" nativos do Scratch usados pelos argumentos NUMBER/STRING dos
 * blocos de hardware (math_number, text).
 *
 * Diferente do hub-web (que usa a máquina de precedência ORDER_* do
 * Blockly.Generator para evitar parênteses desnecessários), aqui cada
 * operador binário sempre retorna sua expressão já entre parênteses. É um
 * pouco menos "bonito" no C++ gerado, mas garante precedência correta sem
 * precisar reimplementar a tabela de ordens do Blockly.
 */
import {cppGenerator} from './core';

cppGenerator.forBlock.math_number = (block, generator) => generator.getFieldValue(block, 'NUM', '0');

const ARDUINO_CONSTANTS = new Set(['HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP', 'true', 'false']);

cppGenerator.forBlock.text = (block, generator) => {
    const text = generator.getFieldValue(block, 'TEXT', '');
    const isNumeric = text !== '' && !isNaN(parseFloat(text)) && isFinite(text);
    if (isNumeric || ARDUINO_CONSTANTS.has(text)) return text;
    return `"${generator.escapeString(text)}"`;
};

const ARITHMETIC_OPERATORS = {
    ADD: '+',
    MINUS: '-',
    MULTIPLY: '*',
    DIVIDE: '/',
    POWER: '^' // C++ não tem operador de potência; mantido apenas por paridade visual com o bloco.
};

cppGenerator.forBlock.uploadOperators_math_arithmetic = (block, generator) => {
    const op = ARITHMETIC_OPERATORS[generator.getFieldValue(block, 'OP', 'ADD')];
    const a = generator.valueToCode(block, 'A', '0');
    const b = generator.valueToCode(block, 'B', '0');
    return `(${a} ${op} ${b})`;
};

const COMPARE_OPERATORS = {
    EQ: '==',
    NEQ: '!=',
    LT: '<',
    LTE: '<=',
    GT: '>',
    GTE: '>='
};

cppGenerator.forBlock.uploadOperators_logic_compare = (block, generator) => {
    const op = COMPARE_OPERATORS[generator.getFieldValue(block, 'OP', 'EQ')];
    const a = generator.valueToCode(block, 'A', '0');
    const b = generator.valueToCode(block, 'B', '0');
    return `(${a} ${op} ${b})`;
};

cppGenerator.forBlock.uploadOperators_logic_operation = (block, generator) => {
    const op = generator.getFieldValue(block, 'OP', 'AND') === 'AND' ? '&&' : '||';
    const a = generator.valueToCode(block, 'A', 'false');
    const b = generator.valueToCode(block, 'B', 'false');
    return `(${a} ${op} ${b})`;
};

cppGenerator.forBlock.uploadOperators_logic_negate = (block, generator) => {
    const operand = generator.valueToCode(block, 'OPERAND', 'true');
    return `!(${operand})`;
};

cppGenerator.forBlock.uploadOperators_math_map = (block, generator) => {
    const value = generator.valueToCode(block, 'VALUE', '0');
    const fromLow = generator.valueToCode(block, 'FROM_LOW', '0');
    const fromHigh = generator.valueToCode(block, 'FROM_HIGH', '1023');
    const toLow = generator.valueToCode(block, 'TO_LOW', '0');
    const toHigh = generator.valueToCode(block, 'TO_HIGH', '255');
    return `map(${value}, ${fromLow}, ${fromHigh}, ${toLow}, ${toHigh})`;
};

cppGenerator.forBlock.uploadOperators_math_number_slider = (block, generator) => (
    generator.getFieldValue(block, 'NUM', '128')
);

cppGenerator.forBlock.uploadOperators_math_angle = (block, generator) => (
    generator.getFieldValue(block, 'NUM', '90')
);

cppGenerator.forBlock.uploadOperators_logic_boolean = (block, generator) => (
    generator.getFieldValue(block, 'BOOL', 'TRUE') === 'TRUE' ? 'true' : 'false'
);
