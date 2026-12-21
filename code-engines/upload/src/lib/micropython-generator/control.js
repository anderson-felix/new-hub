/**
 * Tradução MicroPython dos blocos de controle de fluxo (uploadControl).
 */
import {microPythonGenerator} from './core';

microPythonGenerator.forBlock.uploadControl_setup_block = () => '';
microPythonGenerator.forBlock.uploadControl_loop_block = () => '';

microPythonGenerator.forBlock.uploadControl_wait_block = (block, generator) => {
    const time = generator.valueToCode(block, 'TIME', '1000');
    generator.definitions_.import_time = 'import time';
    return `time.sleep_ms(${time})\n`;
};

microPythonGenerator.forBlock.uploadControl_if_block = (block, generator) => {
    const condition = generator.valueToCode(block, 'CONDITION', 'False');
    const body = generator.statementToCode(block, 'SUBSTACK');
    return generator.pyBlock(`if ${condition}`, body);
};

microPythonGenerator.forBlock.uploadControl_if_else_block = (block, generator) => {
    const condition = generator.valueToCode(block, 'CONDITION', 'False');
    const doBody = generator.statementToCode(block, 'SUBSTACK').trimEnd();
    const elseBody = generator.statementToCode(block, 'SUBSTACK2').trimEnd();
    return `if ${condition}:\n${doBody ? generator.indent(doBody) : '    pass'}\n` +
        `else:\n${elseBody ? generator.indent(elseBody) : '    pass'}\n`;
};

microPythonGenerator.forBlock.uploadControl_repeat_block = (block, generator) => {
    const times = generator.valueToCode(block, 'TIMES', '10');
    const body = generator.statementToCode(block, 'SUBSTACK');
    const i = generator.nextLoopVar();
    return generator.pyBlock(`for ${i} in range(${times})`, body);
};

microPythonGenerator.forBlock.uploadControl_while_block = (block, generator) => {
    const condition = generator.valueToCode(block, 'CONDITION', 'False');
    const body = generator.statementToCode(block, 'SUBSTACK');
    return generator.pyBlock(`while ${condition}`, body);
};

microPythonGenerator.forBlock.uploadControl_forever_block = (block, generator) => {
    const body = generator.statementToCode(block, 'SUBSTACK');
    return generator.pyBlock('while True', body);
};
