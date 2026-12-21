/**
 * Tradução C++ dos blocos de controle de fluxo (uploadControl).
 * Opcodes reais na VM: 'uploadControl_<opcode>' (prefixo da extensão).
 */
import {cppGenerator} from './core';

// Âncoras: o corpo real é lido por generateCppCode (index.js) via block.next,
// não por aqui — setup_block/loop_block em si não geram código próprio.
cppGenerator.forBlock.uploadControl_setup_block = () => '';
cppGenerator.forBlock.uploadControl_loop_block = () => '';

cppGenerator.forBlock.uploadControl_wait_block = (block, generator) => {
    const time = generator.valueToCode(block, 'TIME', '1000');
    return `delay(${time});\n`;
};

cppGenerator.forBlock.uploadControl_if_block = (block, generator) => {
    const condition = generator.valueToCode(block, 'CONDITION', 'false');
    const body = generator.statementToCode(block, 'SUBSTACK');
    return generator.blockWrap(`if (${condition})`, body);
};

cppGenerator.forBlock.uploadControl_if_else_block = (block, generator) => {
    const condition = generator.valueToCode(block, 'CONDITION', 'false');
    const doBody = generator.indent(generator.statementToCode(block, 'SUBSTACK').trimEnd());
    const elseBody = generator.indent(generator.statementToCode(block, 'SUBSTACK2').trimEnd());
    return `if (${condition}) {\n${doBody}\n} else {\n${elseBody}\n}\n`;
};

cppGenerator.forBlock.uploadControl_repeat_block = (block, generator) => {
    const times = generator.valueToCode(block, 'TIMES', '10');
    const body = generator.statementToCode(block, 'SUBSTACK');
    const i = generator.nextLoopVar();
    return generator.blockWrap(`for (int ${i} = 0; ${i} < ${times}; ${i}++)`, body);
};

cppGenerator.forBlock.uploadControl_while_block = (block, generator) => {
    const condition = generator.valueToCode(block, 'CONDITION', 'false');
    const body = generator.statementToCode(block, 'SUBSTACK');
    return generator.blockWrap(`while (${condition})`, body);
};

cppGenerator.forBlock.uploadControl_forever_block = (block, generator) => {
    const body = generator.statementToCode(block, 'SUBSTACK');
    return generator.blockWrap('while (true)', body);
};
