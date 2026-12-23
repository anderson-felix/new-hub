import uiText from './ui-text';
/**
 * Checagem de sintaxe leve, sem depender de rede nem de um parser completo
 * (nada de compilador C++/Python de verdade rodando no navegador — isso
 * exigiria reimplementar um, o que não é viável aqui). Detecta os erros de
 * sintaxe mais comuns que um iniciante comete: delimitador não fechado
 * (`(`, `[`, `{`), fechamento sem abertura correspondente, string não
 * fechada e comentário de bloco não fechado (C++). Não pega erros
 * semânticos (função/variável inexistente) — isso só um compilador de
 * verdade sabe.
 */

const PAIRS = {'(': ')', '[': ']', '{': '}'};
const CLOSERS = {')': '(', ']': '[', '}': '{'};

/**
 * @param {string} code - código a checar.
 * @param {'cpp'|'python'} language - dialeto (muda como comentários/strings
 *   triplas são reconhecidos).
 * @returns {Array<{line: number, ch: number, message: string}>} problemas encontrados.
 */
export const checkSyntax = function (code, language) {
    const problems = [];
    const stack = []; // {char, line, ch}
    const lines = code.split('\n');

    let inBlockComment = false; // /* ... */ (C++)
    let inString = null; // '"' ou "'" ou "'''"/'"""' (Python)

    for (let lineNumber = 0; lineNumber < lines.length; lineNumber++) {
        const line = lines[lineNumber];

        for (let ch = 0; ch < line.length; ch++) {
            const char = line[ch];
            const rest = line.slice(ch);

            if (inBlockComment) {
                if (rest.startsWith('*/')) {
                    inBlockComment = false;
                    ch += 1;
                }
                continue;
            }

            if (inString) {
                if (rest.startsWith(inString)) {
                    ch += inString.length - 1;
                    inString = null;
                } else if (inString.length === 1 && char === '\\') {
                    ch += 1; // pula o próximo caractere escapado
                } else if (inString.length === 1 && ch === line.length - 1) {
                    // Aspas simples/duplas não fecham na mesma linha: erro,
                    // exceto se a linha terminar com `\` (continuação).
                    if (char !== '\\') {
                        problems.push({
                            line: lineNumber,
                            ch: 0,
                            message: uiText('String não fechada nesta linha.')
                        });
                        inString = null;
                    }
                }
                continue;
            }

            // Comentários
            if (language === 'python' && char === '#') break; // resto da linha é comentário
            if (language !== 'python' && char === '/' && line[ch + 1] === '/') break;
            if (language !== 'python' && char === '/' && line[ch + 1] === '*') {
                inBlockComment = true;
                ch += 1;
                continue;
            }

            // Strings
            if (language === 'python' && (rest.startsWith('\'\'\'') || rest.startsWith('"""'))) {
                inString = rest.slice(0, 3);
                ch += 2;
                continue;
            }
            if (char === '"' || char === '\'') {
                inString = char;
                continue;
            }

            // Delimitadores
            if (PAIRS[char]) {
                stack.push({char, line: lineNumber, ch});
            } else if (CLOSERS[char]) {
                const top = stack[stack.length - 1];
                if (!top || top.char !== CLOSERS[char]) {
                    problems.push({
                        line: lineNumber,
                        ch,
                        message: `"${char}" sem "${CLOSERS[char]}" correspondente antes dele.`
                    });
                } else {
                    stack.pop();
                }
            }
        }

        // Strings de aspas simples "vazam" pra próxima linha só se a linha
        // terminou com `\`; senão o loop acima já reportou o erro e limpou
        // `inString`. Não há mais nada a fazer aqui por linha.
    }

    if (inBlockComment) {
        problems.push({
            line: lines.length - 1,
            ch: 0,
            message: uiText('Comentário de bloco "/*" não fechado com "*/".')
        });
    }

    if (inString && inString.length === 3) {
        problems.push({
            line: lines.length - 1,
            ch: 0,
            message: uiText('String de aspas triplas ({0}) não fechada.', inString)
        });
    }

    for (const open of stack) {
        problems.push({
            line: open.line,
            ch: open.ch,
            message: uiText('"{0}" nunca foi fechado com "{1}".', open.char, PAIRS[open.char])
        });
    }

    return problems;
};
