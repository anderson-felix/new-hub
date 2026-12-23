import { compileCode } from "@/_base/services/compile/compileCode";
import { t } from '@/i18n';

const channel = "picode.code/1";
const chunkSize = 48 * 1024;
const errors: Record<string, string> = {
  cancelled: t('Exportação cancelada. O projeto continua aberto.'),
  file: t('Não foi possível salvar a cópia neste dispositivo.'),
  busy: t('O aplicativo ainda está concluindo outra operação.'),
  usb: t('A placa não confirmou a gravação. Confira o cabo e a placa selecionada.'),
  invalid: t('O aplicativo recusou os dados enviados.'),
};
type Pending = { id: number; finish(error?: Error): void };
type Options = { back(): void; status(text: string): void; current(): boolean };
type NativeWindow = Window & { ReactNativeWebView?: { postMessage(data: string): void } };

export function connectMobile({ back, status, current }: Options) {
  const native = (window as NativeWindow).ReactNativeWebView;
  if (!native || window !== window.top) return null;

  const editor = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, "0")).join("");
  const lifetime = new AbortController();
  let token: string | undefined;
  let connected = false;
  let connectionVersion = 0;
  let usb = false;
  let pending: Pending | undefined;
  let sequence = 0;
  let flashing = false;
  let uncertain = false;
  const send = (type: string, fields = {}) =>
    native.postMessage(JSON.stringify({ channel, editor, token, type, ...fields }));

  function receive(event: MessageEvent) {
    // RN 11.16 dispatches a synthetic message on document (Android) or window (iOS).
    if (event.source || event.origin || typeof event.data !== "string") return;
    if (event.data === "mobile-app") { send("hello"); return; }
    let message;
    try { message = JSON.parse(event.data); } catch { return; }
    if (message?.channel !== channel || message.editor !== editor) return;
    if (message.type === "ready") {
      if (!message.token || typeof message.token !== "string") return;
      token = message.token;
      usb = message.usb === true;
      send("open");
    } else if (!token) return;
    switch (message.type) {
      case "ready":
      case "connection":
        if (connected !== (message.connected === true)) connectionVersion++;
        connected = message.connected === true;
        status(!usb ? t('USB indisponível no aplicativo') : connected ? t('USB conectado') : t('Aguardando placa USB'));
        break;
      case "back":
        back();
        break;
      case "ok":
      case "error":
        if (pending && pending.id === message.id) {
          pending.finish(message.type === "ok" ? undefined :
            new Error(errors[message.reason] || t('A operação falhou no aplicativo.')));
        }
        break;
    }
  }

  function request(type: string, fields: object, signal: AbortSignal) {
    return new Promise<void>((resolve, reject) => {
      if (!token) return reject(new Error(t('O aplicativo não respondeu. Verifique a versão instalada.')));
      if (pending || signal.aborted || !current()) return reject(new Error(t('Operação interrompida.')));
      const id = ++sequence;
      const abort = () => finish(new Error(t('Operação interrompida.')));
      const timer = window.setTimeout(() => {
        if (type === "flash") uncertain = true;
        finish(new Error(type === "flash" ? t('Sem resposta da placa. Confira o dispositivo antes de reabrir o projeto.') :
          t('O aplicativo não confirmou a exportação.')));
      }, type === "save" ? 120000 : type === "flash" ? 60000 : 10000);
      function finish(error?: Error) {
        if (pending?.id !== id) return;
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        pending = undefined;
        if (error) reject(error);
        else resolve();
      }
      pending = { id, finish };
      signal.addEventListener("abort", abort, { once: true });
      try { send(type, { ...fields, id }); } catch { finish(new Error(t('Falha ao comunicar com o aplicativo.'))); }
    });
  }

  async function save(file: Blob, name: string, signal: AbortSignal) {
    if (file.size > 64 * 1024 * 1024) throw new Error(t('A exportação no aplicativo aceita arquivos de até 64 MiB.'));
    await request("start", { name, size: file.size }, signal);
    try {
      for (let offset = 0; offset < file.size; offset += chunkSize) {
        const bytes = new Uint8Array(await file.slice(offset, offset + chunkSize).arrayBuffer());
        let binary = "";
        for (const byte of bytes) binary += String.fromCharCode(byte);
        await request("chunk", { offset, data: btoa(binary) }, signal);
      }
      await request("save", {}, signal);
    } catch (error) {
      if (!lifetime.signal.aborted) send("cancel", { id: ++sequence });
      throw error;
    }
  }

  async function upload(board: string, code: string, libraries: File[], writing: () => void) {
    if (!token || !usb) throw new Error(t('Esta versão do aplicativo não oferece gravação USB.'));
    if (board !== "arduino-uno" && board !== "arduino-nano") {
      throw new Error(t('No aplicativo, selecione Arduino Uno ou Nano para gravar.'));
    }
    if (libraries.length) throw new Error(t('O compilador móvel ainda não aceita bibliotecas ZIP.'));
    if (!connected || uncertain) throw new Error(t('Verifique a conexão USB e reabra o projeto se necessário.'));
    if (flashing || pending || !current()) throw new Error(t('Operação indisponível.'));
    flashing = true;
    try {
      const version = connectionVersion;
      const board_fqbn = board === "arduino-uno" ? "arduino:avr:uno" : "arduino:avr:nano";
      const result = await compileCode({ board_fqbn, code }, lifetime.signal).catch(() => {
        throw new Error(t('Falha na compilação. Confira o código e a conexão com o hub.'));
      });
      const bytes = result?.build_data;
      const limit = board === "arduino-uno" ? 32256 : 30720;
      if (result?.board_fqbn !== board_fqbn || !Array.isArray(bytes) || !bytes.length || bytes.length > limit ||
          bytes.some(n => !Number.isInteger(n) || n < 0 || n > 255)) {
        throw new Error(t('A compilação retornou uma imagem inválida para a placa selecionada.'));
      }
      if (!connected || version !== connectionVersion || lifetime.signal.aborted || !current()) {
        throw new Error(t('A conexão USB mudou durante a compilação. Confira a placa e tente novamente.'));
      }
      writing();
      await request("flash", { board_fqbn, build_data: bytes, compiler_message: "" }, lifetime.signal);
    } finally {
      flashing = false;
    }
  }

  window.addEventListener("message", receive);
  document.addEventListener("message", receive as EventListener);
  status(t('Conectando ao aplicativo…'));
  send("hello");
  const handshake = window.setTimeout(() => {
    if (!token) status(t('Atualize o aplicativo para exportar arquivos e usar USB.'));
  }, 5000);

  return {
    save, upload,
    dispose() {
      clearTimeout(handshake);
      window.removeEventListener("message", receive);
      document.removeEventListener("message", receive as EventListener);
      lifetime.abort();
      pending?.finish(new Error(t('O projeto foi fechado.')));
      if (token) send("close");
    },
  };
}
