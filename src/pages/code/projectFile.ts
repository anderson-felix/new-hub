import { isAxiosError } from "axios";
import { api } from "@/_base/classes/api";
import { t } from '@/i18n';

export function storageUrl(link: string) {
  let url: URL;
  try {
    url = new URL(link, window.location.origin);
  } catch {
    throw new Error(t('O link de leitura do projeto é inválido.'));
  }
  const local = url.protocol === "http:" && window.location.protocol === "http:" &&
    url.hostname === "127.0.0.1" && window.location.hostname === url.hostname;
  if (url.username || url.password || (url.protocol !== "https:" && url.origin !== window.location.origin && !local)) {
    throw new Error(t('O link de leitura do projeto não é permitido.'));
  }
  return url;
}

export const transferOptions = {
  credentials: "omit", referrerPolicy: "no-referrer", redirect: "error", cache: "no-store",
} as const;

type Confirmation = { revision: number; uploadId: string; size: number };

// Keep the receipt in the active editor, never the signed URL. If even the retry
// lost its response, resolve that commit before uploading a different snapshot.
export function createProjectWriter(id: string, isCurrent: () => boolean) {
  const path = `code/project/${encodeURIComponent(id)}/sb3`;
  let pending: { body: Confirmation; change: number } | undefined;

  return async function save(revision: number, change: number, snapshot: () => Promise<Blob>, signal: AbortSignal) {
    function checkSession() {
      if (signal.aborted || !isCurrent()) throw new Error();
    }
    try {
      checkSession();
      if (!pending) {
        const file = await snapshot();
        checkSession();
        const { data } = await api.post<{ url: string; uploadId: string }>(path + "/upload", { revision }, { signal });
        if (!data.url || !data.uploadId) throw new Error();
        checkSession();
        const put = await fetch(storageUrl(data.url), {
          ...transferOptions, method: "PUT", body: file, signal, headers: { "Content-Type": "application/x.scratch.sb3" },
        });
        if (!put.ok) throw new Error();
        pending = { body: { revision, uploadId: data.uploadId, size: file.size }, change };
      }
      const receipt = pending;
      const confirm = () => {
        checkSession();
        return api.post<{ revision: number }>(path + "/confirm", receipt.body, { signal, timeout: 15000 });
      };
      const response = await confirm().catch(error => {
        if (!isAxiosError(error) || (error.response && error.response.status < 500)) throw error;
        return confirm();
      });
      checkSession();
      if (response.data.revision !== receipt.body.revision + 1) throw new Error();
      pending = undefined;
      return { revision: response.data.revision, change: receipt.change };
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status === 400 || status === 422) pending = undefined;
      if (status === 409) throw new Error(t('Outra revisão já foi salva. Exporte suas alterações antes de reabrir o projeto.'));
      if (status === 401 || status === 403) throw new Error(t('Sem permissão para salvar. Exporte uma cópia antes de sair.'));
      if (status === 503 && isAxiosError(error) && error.response?.data?.error === "codeStorageUnavailable") {
        throw new Error(t('Armazenamento do Code indisponível. Tente novamente ou exporte uma cópia antes de sair.'));
      }
      throw new Error(t('Não foi possível confirmar o salvamento. Tente novamente ou exporte uma cópia.'));
    }
  };
}
