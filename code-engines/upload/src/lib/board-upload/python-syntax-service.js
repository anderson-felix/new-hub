import uiText from '../ui-text';
/**
 * Cliente do endpoint `/checkPythonSyntax` do compiler-api: roda o parser
 * real do CPython (`ast.parse`) no código MicroPython gerado. Diferente de
 * `lib/syntax-check.js` (heurística client-side, sem rede, só detecta
 * delimitador/string não fechados), esse aqui pega qualquer erro de sintaxe
 * de verdade e devolve tipo do erro, linha, coluna e o trecho da linha
 * problemática - a mesma "camada de compilador" que o fluxo C++/Arduino já
 * tem via compiler-service.js, só que pra uma linguagem interpretada.
 */

const CHECK_TIMEOUT_MS = 15000;

/**
 * @param {string} code - código MicroPython a validar.
 * @returns {Promise<object>} diagnóstico `{valid, errorType, line, column, message, lineText}`.
 */
export const checkPythonSyntax = async function (code) {
    const apiUrl = process.env.COMPILER_API_URL || '';
    const apiKey = process.env.COMPILER_API_KEY || '';

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);

    const headers = {'Content-Type': 'application/json'};
    if (apiKey) headers['X-API-KEY'] = apiKey;

    let response;
    try {
        response = await fetch(`${apiUrl}/checkPythonSyntax`, {
            method: 'POST',
            headers,
            body: JSON.stringify({code}),
            signal: controller.signal
        });
    } catch (error) {
        throw new Error(uiText('Servidor Offline ou Erro de Conexão'));
    } finally {
        clearTimeout(timeoutId);
    }

    if (!response.ok) {
        if (response.status === 500) {
            throw new Error(uiText('Erro no Servidor de Compilação, tente novamente mais tarde.'));
        }
        throw new Error(uiText('Erro HTTP: {0}', response.status));
    }

    return response.json();
};

/**
 * Monta uma mensagem de erro legível a partir do resultado de
 * `checkPythonSyntax` (com `valid: false`), pronta pra exibir no
 * `onError` do fluxo de upload.
 * @param {{errorType: ?string, line: ?number, message: ?string, lineText: ?string}} result - resultado inválido.
 * @returns {string} mensagem formatada.
 */
export const formatSyntaxError = function (result) {
    const tipo = result.errorType || uiText('Erro de sintaxe');
    const local = result.line ? ` (linha ${result.line})` : '';
    const detalhe = result.message || uiText('Código inválido.');
    const trecho = result.lineText ? ` — "${result.lineText}"` : '';
    return `${tipo}${local}: ${detalhe}${trecho}`;
};
