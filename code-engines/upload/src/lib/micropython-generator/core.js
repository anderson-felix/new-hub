/**
 * Núcleo do gerador de código MicroPython (ESP32) do Upload Mode.
 *
 * Irmão do cpp-generator (ver core.js de lá para a explicação de por que isto
 * percorre `target.blocks` do scratch-vm diretamente em vez de usar a API de
 * Block do Blockly). A diferença aqui é a saída: Python usa indentação em vez
 * de chaves, e o script roda "solto" — sem setup()/loop() — então o bloco
 * `setup_block` vira código de topo (roda uma vez) e `loop_block` vira o
 * corpo de um `while True:` no final.
 */

class MicroPythonGenerator {
    constructor () {
        this.forBlock = Object.create(null);
        this.definitions_ = Object.create(null);
        this.blocks = null;
        this._loopVarIndex = 0;
    }

    init (blocksContainer) {
        this.blocks = blocksContainer;
        this.definitions_ = Object.create(null);
        this._loopVarIndex = 0;
    }

    getBlock (id) {
        return id ? this.blocks.getBlock(id) : null;
    }

    getFieldValue (block, fieldName, fallback = '') {
        const field = block.fields && block.fields[fieldName];
        return field ? field.value : fallback;
    }

    // Código de um input de valor (reporter), com fallback se estiver vazio.
    valueToCode (block, inputName, fallback = '0') {
        const input = block.inputs && block.inputs[inputName];
        if (!input) return fallback;
        const target = this.getBlock(input.block);
        if (!target) return fallback;
        const code = this.blockToCode(target);
        return code === '' ? fallback : code;
    }

    // Código de uma pilha de comandos conectada a um input de bloco C (SUBSTACK etc).
    statementToCode (block, inputName) {
        const input = block.inputs && block.inputs[inputName];
        return this.stackToCode(input ? input.block : null);
    }

    // Percorre a cadeia `next` a partir de um id de bloco, concatenando o código.
    stackToCode (firstBlockId) {
        let code = '';
        let id = firstBlockId;
        while (id) {
            const block = this.getBlock(id);
            if (!block) break;
            code += this.blockToCode(block);
            id = block.next;
        }
        return code;
    }

    blockToCode (block) {
        if (!block) return '';
        const fn = this.forBlock[block.opcode];
        if (!fn) return `# TODO: bloco sem gerador MicroPython: ${block.opcode}\n`;
        const result = fn(block, this);
        return typeof result === 'string' ? result : '';
    }

    // Nome de variável de laço livre para blocos `repeat` aninhados.
    nextLoopVar () {
        const names = ['i', 'j', 'k', 'l', 'm', 'n'];
        const name = names[this._loopVarIndex] || `i${this._loopVarIndex}`;
        this._loopVarIndex++;
        return name;
    }

    // Sanitiza nome de variável/lista do Scratch para um identificador Python válido.
    sanitizeName (rawName) {
        let name = String(rawName).replace(/[^a-zA-Z0-9_]/g, '_');
        if (!name || /^[0-9]/.test(name)) name = `_${name}`;
        return name;
    }

    escapeString (text) {
        return String(text)
            .replace(/\\/g, '\\\\')
            .replace(/"/g, '\\"')
            .replace(/\n/g, '\\n');
    }

    // Indenta cada linha não vazia de `code` em 4 espaços (convenção Python).
    indent (code) {
        if (!code) return '';
        return code
            .split('\n')
            .map(line => (line ? `    ${line}` : line))
            .join('\n');
    }

    // Monta `header:\n    <corpo indentado>\n`, com `pass` se o corpo for vazio.
    pyBlock (header, body) {
        const trimmed = (body || '').trimEnd();
        if (!trimmed) return `${header}:\n    pass\n`;
        return `${header}:\n${this.indent(trimmed)}\n`;
    }

    // Monta o script .py final: imports/globais no topo, código do
    // `setup_block` uma vez, e o código do `loop_block` dentro de
    // `while True:`. Mesma convenção de prefixo do cpp-generator:
    //  - `import_*` -> vai para o topo (import ...)
    //  - `setup_*`  -> linha de configuração automática (criação de Pin etc.)
    //  - qualquer outra chave -> declaração global (variável, função helper)
    finish (setupCode, loopCode) {
        const imports = [];
        const globals = [];
        const autoSetups = [];

        for (const key in this.definitions_) {
            const def = this.definitions_[key];
            if (key.startsWith('import_')) imports.push(def);
            else if (key.startsWith('setup_')) autoSetups.push(def);
            else globals.push(def);
        }

        let header = '';
        if (imports.length) header += `${imports.join('\n')}\n\n`;
        if (globals.length) header += `${globals.join('\n\n')}\n\n`;

        let topLevel = autoSetups.join('\n');
        const userSetup = (setupCode || '').trimEnd();
        if (userSetup) topLevel += (topLevel ? '\n' : '') + userSetup;
        if (topLevel) topLevel += '\n\n';

        const loopBody = this.indent((loopCode || '').trimEnd());

        return `${header}${topLevel}while True:\n${loopBody ? loopBody : '    pass'}\n`;
    }
}

export const microPythonGenerator = new MicroPythonGenerator();
