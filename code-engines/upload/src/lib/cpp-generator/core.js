/**
 * Núcleo do gerador de código C++ (Arduino) do Upload Mode.
 *
 * Diferente do hub-web (Blockly puro, com Blockly.Generator/Block API), este
 * editor roda sobre scratch-vm/scratch-blocks: os blocos de
 * upload-mode-extension/* são stubs na VM (não executam nada de verdade) e a
 * árvore real fica em `target.blocks` (instância de `Blocks` do scratch-vm).
 * Este gerador percorre essa árvore diretamente pelo opcode de cada bloco.
 *
 * Forma de um bloco em `target.blocks.getBlock(id)`:
 *   { id, opcode, next, parent, fields: {NOME: {value}}, inputs: {NOME: {block}} }
 *
 * Opcodes de blocos vindos de extensões scratch-vm são prefixados pelo id da
 * extensão (ex.: 'uploadControl_setup_block'); blocos nativos do Scratch
 * (math_number, text, data_variable, etc.) mantêm o opcode puro.
 */

class CppGenerator {
    constructor () {
        this.forBlock = Object.create(null);
        this.definitions_ = Object.create(null);
        this.blocks = null;
        this._loopVarIndex = 0;
    }

    /**
     * Reinicia o estado do gerador para uma nova geração de código.
     * @param {object} blocksContainer - `target.blocks` do alvo sendo gerado.
     */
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
        if (!fn) return `// TODO: bloco sem gerador C++: ${block.opcode}\n`;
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

    // Sanitiza nome de variável/lista do Scratch para um identificador C++ válido.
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

    // Indenta cada linha não vazia de `code` em 2 espaços.
    indent (code) {
        if (!code) return '';
        return code
            .split('\n')
            .map(line => (line ? `  ${line}` : line))
            .join('\n');
    }

    // Monta `header {\n  <body indentado>\n}\n`, sem linha em branco se o corpo for vazio.
    blockWrap (header, body) {
        const trimmed = (body || '').trimEnd();
        if (!trimmed) return `${header} {\n}\n`;
        return `${header} {\n${this.indent(trimmed)}\n}\n`;
    }

    // Monta o sketch .ino final a partir das definições coletadas em
    // `definitions_` (chaveadas por convenção de prefixo) e do código dos
    // blocos `setup_block`/`loop_block`.
    //  - `include_*` -> vai para o topo (#include)
    //  - `setup_*`   -> vira uma linha dentro de setup() (pinMode, Serial.begin...)
    //  - qualquer outra chave -> declaração global (variável, função helper)
    finish (setupCode, loopCode) {
        const includes = [];
        const globals = [];
        const autoSetups = [];

        for (const key in this.definitions_) {
            const def = this.definitions_[key];
            if (key.startsWith('include_')) includes.push(def);
            else if (key.startsWith('setup_')) autoSetups.push(def);
            else globals.push(def);
        }

        let header = '';
        if (includes.length) header += `${includes.join('\n')}\n\n`;
        if (globals.length) header += `${globals.join('\n\n')}\n\n`;

        let setupBody = autoSetups.map(line => `  ${line}`).join('\n');
        const userSetup = this.indent((setupCode || '').trimEnd());
        if (userSetup) setupBody += (setupBody ? '\n' : '') + userSetup;
        if (setupBody) setupBody += '\n';

        const loopBody = this.indent((loopCode || '').trimEnd());

        return `${header}void setup() {\n${setupBody}}\n\nvoid loop() {\n${loopBody ? `${loopBody}\n` : ''}}\n`;
    }
}

export const cppGenerator = new CppGenerator();
