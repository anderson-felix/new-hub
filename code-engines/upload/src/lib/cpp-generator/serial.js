/**
 * Tradução C++ do bloco de comunicação serial (uploadSerial).
 */
import {cppGenerator} from './core';

cppGenerator.forBlock.uploadSerial_board_serial_print = (block, generator) => {
    const content = generator.valueToCode(block, 'CONTENT', '""');
    generator.definitions_.setup_serial = 'Serial.begin(9600);';
    return `Serial.println(String(${content}));\n`;
};
