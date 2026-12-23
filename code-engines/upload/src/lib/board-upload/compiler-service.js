import uiText from '../ui-text';
/**
 * Cliente do serviço externo de compilação: envia o C++ gerado e recebe de
 * volta o binário (.hex) pronto pra gravar na placa. Porta de
 * `hub-web/src/_base/services/code/{compile,CompilerService}.ts`.
 *
 * Diferença importante: hub-web é Next.js e faz essa chamada num API route
 * (lado servidor), então a chave da API nunca chega ao navegador. code_hub é
 * um SPA estático sem backend próprio — não tem onde esconder a chave, então
 * ela vai exposta no bundle do cliente. Aceitável para uso local/educacional,
 * mas não é o mesmo modelo de segurança do hub-web.
 */

const COMPILE_TIMEOUT_MS = 60000;

// arduino-cli repassa o formato de erro do GCC: "<arquivo>.ino:<linha>:<coluna>:
// error: <mensagem>". O nome do .ino é um temp file aleatório do backend, mas a
// LINHA bate 1:1 com o código do editor (o backend grava `code` no .ino sem
// adicionar nada antes) - por isso dá pra usar direto pra marcar a linha certa.
const CPP_ERROR_PATTERN = /\.ino:(\d+):(\d+):\s*(?:fatal error|error):\s*(.+)/;

// Erro de LINKER (fase depois da compilação, quando falta uma função
// obrigatória) - não tem "arquivo:linha:coluna", só o nome do símbolo que
// não foi encontrado. Sem isso, `setup()`/`loop()` faltando (ou renomeado
// por engano, tipo "loop7") nunca aponta linha nenhuma - dá pra pelo menos
// avisar o que falta, marcando o topo do arquivo.
const UNDEFINED_REFERENCE_PATTERN = /undefined reference to `(\w+)'/;
const REQUIRED_FUNCTIONS = new Set(['setup', 'loop']);

/**
 * Extrai a primeira ocorrência de erro de compilação C++ do log bruto do
 * arduino-cli, no mesmo formato `{errorType, line, column, message}` que o
 * backend usa pra sintaxe Python (ver python-syntax-service.js) - assim o
 * editor pode tratar os dois de forma uniforme.
 * @param {string} logs - log bruto devolvido pelo backend no campo `logs`.
 * @returns {?object} `{errorType, line, column, message}`, ou `null` se não achar.
 */
export const parseCompileError = function (logs) {
    if (!logs) return null;

    const compileMatch = CPP_ERROR_PATTERN.exec(logs);
    if (compileMatch) {
        return {
            errorType: 'CompileError',
            line: Number(compileMatch[1]),
            column: Number(compileMatch[2]),
            message: compileMatch[3].trim()
        };
    }

    const linkMatch = UNDEFINED_REFERENCE_PATTERN.exec(logs);
    if (linkMatch && REQUIRED_FUNCTIONS.has(linkMatch[1])) {
        return {
            errorType: 'LinkError',
            line: 1,
            column: 1,
            message: uiText('Função obrigatória "{0}()" não foi encontrada no código.', linkMatch[1])
        };
    }

    return null;
};

/**
 * Envia `code` (e, opcionalmente, uma ou mais bibliotecas .zip anexadas pelo
 * usuário no modo código - ver text-code-editor.jsx) para
 * `${COMPILER_API_URL}/compilePiboard` e retorna o hex compilado.
 *
 * Sem `libraryFiles` (ou lista vazia), manda o mesmo JSON de sempre. Com
 * bibliotecas, manda multipart/form-data em vez de JSON - o backend
 * (CompileController) decide qual das duas variantes do endpoint chamar pelo
 * Content-Type da requisição, então É PRA NÃO setar 'Content-Type'
 * manualmente nesse caso: o `fetch` calcula o boundary do multipart sozinho
 * a partir do FormData, e um header fixo aqui quebraria isso.
 * @param {string} code - código C++ gerado pelo cpp-generator.
 * @param {File[]} [libraryFiles] - bibliotecas .zip opcionais (modo código, C++ apenas).
 * @returns {Promise<{success: boolean, hex: string, logs: string}>} resultado da compilação.
 */
export const compile = async function (code, libraryFiles) {
    const apiUrl = process.env.COMPILER_API_URL || '';
    const apiKey = process.env.COMPILER_API_KEY || '';

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), COMPILE_TIMEOUT_MS);

    const headers = apiKey ? {'X-API-KEY': apiKey} : {};
    let body;
    if (libraryFiles && libraryFiles.length > 0) {
        body = new FormData();
        body.append('code', code);
        // Mesmo campo "libraries" repetido uma vez por arquivo - é assim que
        // o Spring (List<MultipartFile>) espera múltiplos arquivos no mesmo
        // form-data.
        libraryFiles.forEach(file => body.append('libraries', file, file.name));
    } else {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify({code});
    }

    let response;
    try {
        response = await fetch(`${apiUrl}/compilePiboard`, {
            method: 'POST',
            headers,
            body,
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

    const data = await response.json();
    if (data.error) throw new Error(data.error);

    // A API às vezes responde com o campo "sucess" (erro de digitação legado).
    const isSuccess = data.success || data.sucess;
    if (!isSuccess) {
        const error = new Error(`COMPILATION_ERROR|${data.logs || uiText('Erro desconhecido na compilação.')}`);
        // Log bruto anexado ao objeto (não só embutido na string da
        // mensagem) pra quem for marcar a linha do erro no editor não
        // precisar reparsear o prefixo "COMPILATION_ERROR|" - ver
        // upload-sketch.js.
        error.logs = data.logs;
        throw error;
    }

    return {success: true, hex: data.hex, logs: data.logs};
};
