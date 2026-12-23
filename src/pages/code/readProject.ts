import { isAxiosError } from "axios";
import type { ICodeProject } from "@/_base/interfaces/codeProject/IProject";
import { getCodeProject } from "@/_base/services/codeProject";
import { storageUrl, transferOptions } from "./projectFile";
import { t } from '@/i18n';

export type EngineMode = "upload" | "palco";
export type LoadedProject =
  | { kind: "legacy"; project: ICodeProject }
  | { kind: "sb3"; mode: EngineMode; id: string; name: string; bytes: ArrayBuffer; writableRevision?: number; recovered?: boolean; exportOnlyDraft?: boolean };

// settings.mode and source_code.mode describe the legacy editor, not an SB3 engine.
function resolveSource(metadata: unknown, ownsFolder: boolean) {
  if (!metadata || typeof metadata !== "object" ||
      !("engineMode" in metadata || "sb3Url" in metadata || "sb3Key" in metadata || "sb3Revision" in metadata)) {
    return null;
  }
  const origin = "engineMode" in metadata ? metadata.engineMode : undefined;
  const mode = origin === "code" ? "upload" : origin;
  if (mode !== "upload" && mode !== "palco") {
    throw new Error(t('O projeto não informa um modo de origem reconhecido.'));
  }
  const link = "sb3Url" in metadata ? metadata.sb3Url : undefined;
  const revision = "sb3Revision" in metadata ? metadata.sb3Revision : undefined;
  const writableRevision = "sb3CanWrite" in metadata && metadata.sb3CanWrite === true &&
    typeof revision === "number" && Number.isSafeInteger(revision) && revision >= 0 ? revision : undefined;
  if (revision === 0 && "sb3Key" in metadata && metadata.sb3Key === null && link === undefined) {
    // Older servers have no write capability flag. Only their folder owner
    // can open this empty template, without granting any upload permission.
    const legacyOwner = !("sb3CanWrite" in metadata) && ownsFolder;
    if (writableRevision !== 0 && !legacyOwner) throw new Error(t('O proprietário ainda não salvou este projeto.'));
    const exportOnlyDraft = legacyOwner || ("sb3StorageAvailable" in metadata && metadata.sb3StorageAvailable === false);
    return {
      mode, url: new URL(`/code-engines/${mode}/exemplo.sb3`, window.location.origin),
      writableRevision: exportOnlyDraft ? undefined : writableRevision, exportOnlyDraft,
    } as const;
  }
  if (typeof link !== "string" || !link.trim()) {
    throw new Error(t('A API não forneceu um link de leitura para o .sb3 deste projeto.'));
  }
  return { mode, url: storageUrl(link), writableRevision } as const;
}

function readFailure(status?: number) {
  if (status === 401) return new Error(t('Sessão expirada. Entre novamente no hub.'));
  if (status === 403) return new Error(t('Você não tem permissão para abrir este projeto.'));
  if (status === 404) return new Error(t('Projeto não encontrado.'));
  return new Error(t('Não foi possível consultar o projeto.'));
}

export async function readProject(folderId: string, projectId: string, signal: AbortSignal, userId?: string): Promise<LoadedProject> {
  const project = await getCodeProject(projectId, signal).catch(error => {
    throw readFailure(isAxiosError(error) ? error.response?.status : undefined);
  });
  if (project?.id !== projectId || (folderId !== "shared" && project.folder_id !== folderId)) {
    throw new Error(t('O projeto retornado não corresponde à pasta ou ao ID solicitado.'));
  }
  const source = resolveSource(project.metadata, !!userId && project.folder?.hub_user_id === userId);
  if (!source) {
    if (!project.source_code && !project.metadata?.settings) {
      throw new Error(t('O projeto não contém dados de edição reconhecidos.'));
    }
    return { kind: "legacy", project };
  }

  // The hub's authenticated Axios client must never forward its bearer to object storage.
  const response = await fetch(source.url, {
    signal, ...transferOptions,
  }).catch(() => { throw new Error(t('Falha ao baixar o arquivo .sb3.')); });
  if (response.status === 403 || response.status === 401) {
    throw new Error(t('Acesso ao arquivo recusado. Tente novamente para obter um novo link.'));
  }
  if (response.status === 404) throw new Error(t('O arquivo .sb3 vinculado ao projeto não foi encontrado.'));
  if (!response.ok) throw new Error(t('Falha ao baixar o arquivo .sb3.'));
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength < 4 || new DataView(bytes).getUint32(0) !== 0x504b0304) {
    throw new Error(t('O arquivo recebido não é um projeto .sb3 válido.'));
  }
  return { kind: "sb3", mode: source.mode, id: project.id, name: project.name, bytes,
    writableRevision: source.writableRevision, exportOnlyDraft: "exportOnlyDraft" in source && source.exportOnlyDraft };
}
