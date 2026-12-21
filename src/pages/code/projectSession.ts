import { useAuthStore } from "@/_base/stores/authStore";
import { cookieManager } from "@/_base/utils/tokenManager";
import type { EngineMode, LoadedProject } from "./readProject";

export type RemoteProject = Extract<LoadedProject, { kind: "sb3" }>;

function currentAccount() {
  const { user, school } = useAuthStore.getState();
  return JSON.stringify([user?.id, school?.hub_school_id]);
}

export function projectScope(folderId: string, projectId: string) {
  const account = currentAccount();
  const credential = cookieManager.getToken();
  return {
    key: JSON.stringify([account, folderId, projectId]),
    isCurrent: () => currentAccount() === account && !useAuthStore.getState().isLoadingSession &&
      cookieManager.getToken() === credential,
  };
}

export type ProjectScope = ReturnType<typeof projectScope>;

// Keep only the last interrupted document in this tab. Never put its bytes or credentials in storage.
type Draft = { key: string; mode: EngineMode; revision?: number; bytes: Promise<ArrayBuffer | null> };
let interrupted: Draft | undefined;

export function keepInterruptedDraft(key: string, mode: EngineMode, revision: number | undefined, snapshot: Promise<Blob>) {
  interrupted = { key, mode, revision, bytes: snapshot.then(file => file.arrayBuffer()).catch(() => null) };
}

// Called only after a fresh, authorized project read. A different revision may only be exported.
export async function recoverProject(key: string, project: LoadedProject, signal: AbortSignal) {
  const draft = interrupted;
  if (project.kind !== "sb3" || !draft || draft.key !== key || draft.mode !== project.mode) return project;
  const bytes = await draft.bytes;
  if (signal.aborted || draft !== interrupted || !bytes) return project;
  const sameRevision = draft.revision === project.writableRevision;
  return { ...project, bytes, recovered: true, writableRevision: sameRevision ? project.writableRevision : undefined };
}

export function clearInterruptedDraft(key: string) {
  if (interrupted?.key === key) interrupted = undefined;
}
