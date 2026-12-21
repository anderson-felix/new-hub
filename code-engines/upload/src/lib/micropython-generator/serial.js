/**
 * Tradução MicroPython do bloco de comunicação serial (uploadSerial).
 * `print()` já escreve na serial/REPL por padrão no MicroPython — sem
 * equivalente a `Serial.begin()` para configurar antes.
 */
import {microPythonGenerator} from './core';

microPythonGenerator.forBlock.uploadSerial_board_serial_print = (block, generator) => {
    const content = generator.valueToCode(block, 'CONTENT', '""');
    return `print(${content})\n`;
};
