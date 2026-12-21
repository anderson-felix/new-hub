/**
 * Tradução C++ das variáveis escalares nativas do Scratch (categoria
 * "Variáveis" fica visível no Upload Mode — ver comentário em
 * make-toolbox-xml.js — em vez de usar a extensão uploadVariables, que não
 * está registrada em UPLOAD_MODE_EXTENSION_IDS).
 *
 * Como o Scratch não tipa variáveis, todas viram `float` no C++ gerado
 * (mesma escolha padrão do gerador de referência do hub-web para variáveis
 * sem um tipo "String" explícito). Atribuir texto a uma variável não vai
 * compilar; é uma limitação conhecida, não um bug.
 */
import {cppGenerator} from './core';

// Nome sanitizado da variável escalar referenciada pelo campo VARIABLE do bloco.
const resolveVarName = (block, generator) => {
    const field = block.fields && block.fields.VARIABLE;
    const rawName = field ? field.value : 'variavel';
    return generator.sanitizeName(rawName);
};

// Garante a declaração global `float <nome> = 0;` para a variável.
const ensureScalarVar = (generator, varName) => {
    generator.definitions_[`var_${varName}`] = `float ${varName} = 0;`;
};

cppGenerator.forBlock.data_variable = (block, generator) => {
    const varName = resolveVarName(block, generator);
    ensureScalarVar(generator, varName);
    return varName;
};

cppGenerator.forBlock.data_setvariableto = (block, generator) => {
    const varName = resolveVarName(block, generator);
    ensureScalarVar(generator, varName);
    const value = generator.valueToCode(block, 'VALUE', '0');
    return `${varName} = ${value};\n`;
};

cppGenerator.forBlock.data_changevariableby = (block, generator) => {
    const varName = resolveVarName(block, generator);
    ensureScalarVar(generator, varName);
    const delta = generator.valueToCode(block, 'VALUE', '0');
    return `${varName} += ${delta};\n`;
};

// Mostrar/esconder variável no palco não tem efeito no firmware gerado.
cppGenerator.forBlock.data_showvariable = () => '';
cppGenerator.forBlock.data_hidevariable = () => '';
