/**
 * Tradução MicroPython das variáveis escalares nativas do Scratch. Python é
 * dinamicamente tipado, então (diferente do cpp-generator) não existe o
 * problema de escolher `float` vs `String`: a variável só precisa existir
 * antes do `while True:`, com qualquer valor inicial.
 */
import {microPythonGenerator} from './core';

const resolveVarName = (block, generator) => {
    const field = block.fields && block.fields.VARIABLE;
    const rawName = field ? field.value : 'variavel';
    return generator.sanitizeName(rawName);
};

const ensureScalarVar = (generator, varName) => {
    generator.definitions_[`var_${varName}`] = `${varName} = 0`;
};

microPythonGenerator.forBlock.data_variable = (block, generator) => {
    const varName = resolveVarName(block, generator);
    ensureScalarVar(generator, varName);
    return varName;
};

microPythonGenerator.forBlock.data_setvariableto = (block, generator) => {
    const varName = resolveVarName(block, generator);
    ensureScalarVar(generator, varName);
    const value = generator.valueToCode(block, 'VALUE', '0');
    return `${varName} = ${value}\n`;
};

microPythonGenerator.forBlock.data_changevariableby = (block, generator) => {
    const varName = resolveVarName(block, generator);
    ensureScalarVar(generator, varName);
    const delta = generator.valueToCode(block, 'VALUE', '0');
    return `${varName} += ${delta}\n`;
};

microPythonGenerator.forBlock.data_showvariable = () => '';
microPythonGenerator.forBlock.data_hidevariable = () => '';
