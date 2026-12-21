/**
 * Tradução MicroPython dos blocos numéricos/lógicos (uploadOperators) e dos
 * blocos "sombra" nativos do Scratch usados pelos argumentos NUMBER/STRING
 * dos blocos de hardware (math_number, text).
 *
 * Assim como no cpp-generator, cada operador binário retorna sua expressão
 * já entre parênteses para garantir a precedência correta sem precisar de
 * uma tabela de ordens.
 */
import {microPythonGenerator} from './core';

microPythonGenerator.forBlock.math_number = (block, generator) => generator.getFieldValue(block, 'NUM', '0');

microPythonGenerator.forBlock.text = (block, generator) => {
    const text = generator.getFieldValue(block, 'TEXT', '');
    const isNumeric = text !== '' && !isNaN(parseFloat(text)) && isFinite(text);
    if (isNumeric) return text;
    return `"${generator.escapeString(text)}"`;
};

const ARITHMETIC_OPERATORS = {
    ADD: '+',
    MINUS: '-',
    MULTIPLY: '*',
    DIVIDE: '/',
    POWER: '**'
};

microPythonGenerator.forBlock.uploadOperators_math_arithmetic = (block, generator) => {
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

microPythonGenerator.forBlock.uploadOperators_logic_compare = (block, generator) => {
    const op = COMPARE_OPERATORS[generator.getFieldValue(block, 'OP', 'EQ')];
    const a = generator.valueToCode(block, 'A', '0');
    const b = generator.valueToCode(block, 'B', '0');
    return `(${a} ${op} ${b})`;
};

microPythonGenerator.forBlock.uploadOperators_logic_operation = (block, generator) => {
    const op = generator.getFieldValue(block, 'OP', 'AND') === 'AND' ? 'and' : 'or';
    const a = generator.valueToCode(block, 'A', 'False');
    const b = generator.valueToCode(block, 'B', 'False');
    return `(${a} ${op} ${b})`;
};

microPythonGenerator.forBlock.uploadOperators_logic_negate = (block, generator) => {
    const operand = generator.valueToCode(block, 'OPERAND', 'True');
    return `(not ${operand})`;
};

microPythonGenerator.forBlock.uploadOperators_math_map = (block, generator) => {
    const value = generator.valueToCode(block, 'VALUE', '0');
    const fromLow = generator.valueToCode(block, 'FROM_LOW', '0');
    const fromHigh = generator.valueToCode(block, 'FROM_HIGH', '1023');
    const toLow = generator.valueToCode(block, 'TO_LOW', '0');
    const toHigh = generator.valueToCode(block, 'TO_HIGH', '255');
    generator.definitions_.func_map_value = [
        'def map_value(value, from_low, from_high, to_low, to_high):',
        '    return (value - from_low) * (to_high - to_low) / (from_high - from_low) + to_low'
    ].join('\n');
    return `map_value(${value}, ${fromLow}, ${fromHigh}, ${toLow}, ${toHigh})`;
};

microPythonGenerator.forBlock.uploadOperators_math_number_slider = (block, generator) => (
    generator.getFieldValue(block, 'NUM', '128')
);

microPythonGenerator.forBlock.uploadOperators_math_angle = (block, generator) => (
    generator.getFieldValue(block, 'NUM', '90')
);

microPythonGenerator.forBlock.uploadOperators_logic_boolean = (block, generator) => (
    generator.getFieldValue(block, 'BOOL', 'TRUE') === 'TRUE' ? 'True' : 'False'
);
