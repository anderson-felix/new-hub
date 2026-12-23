import uiText from '../ui-text';
/**
 * Cliente do endpoint de compilação C++ pro ESP32 (`/compileEsp32`, core
 * esp32:esp32 no arduino-cli). Diferente do AVR (compiler-service.js, .hex
 * em texto puro), o ESP32 usa partições de flash em offsets fixos - o
 * backend já devolve tudo mesclado num único binário (bootloader +
 * partições + boot_app0 + app) em base64, pronto pra gravar inteiro a
 * partir do endereço 0x0 (ver upload-esp32-sketch.js).
 */

// ESP32 demora mais pra compilar que AVR (toolchain maior, baseado em
// ESP-IDF) - timeout maior que o do compiler-service.js (60s).
const COMPILE_TIMEOUT_MS = 90000;

/**
 * Envia `code` (e, opcionalmente, bibliotecas .zip anexadas pelo usuário no
 * modo código - ver text-code-editor.jsx) para
 * `${COMPILER_API_URL}/compileEsp32` e retorna o binário mesclado.
 *
 * Mesma convenção multipart do AVR (ver compiler-service.js#compile): sem
 * `libraryFiles`, manda JSON de sempre; com bibliotecas, manda
 * multipart/form-data com 'code' + 'libraries' repetido por arquivo, sem
 * setar 'Content-Type' manualmente.
 * @param {string} code - código C++ (Arduino) a compilar para ESP32.
 * @param {File[]} [libraryFiles] - bibliotecas .zip opcionais.
 * @returns {Promise<{success: boolean, binary: string, logs: string}>}
 *   `binary` é a imagem de flash completa em base64.
 */
export const compileEsp32 = async function (code, libraryFiles) {
    const apiUrl = process.env.COMPILER_API_URL || '';
    const apiKey = process.env.COMPILER_API_KEY || '';

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), COMPILE_TIMEOUT_MS);

    const headers = apiKey ? {'X-API-KEY': apiKey} : {};
    let body;
    if (libraryFiles && libraryFiles.length > 0) {
        body = new FormData();
        body.append('code', code);
        libraryFiles.forEach(file => body.append('libraries', file, file.name));
    } else {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify({code});
    }

    let response;
    try {
        response = await fetch(`${apiUrl}/compileEsp32`, {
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

    if (!data.success) {
        const error = new Error(`COMPILATION_ERROR|${data.logs || uiText('Erro desconhecido na compilação.')}`);
        // Mesmo padrão do compiler-service.js: log bruto anexado ao objeto,
        // pra upload-esp32-sketch.js poder extrair a linha do erro sem
        // reparsear a mensagem.
        error.logs = data.logs;
        throw error;
    }

    return {success: true, binary: data.binary, logs: data.logs};
};
