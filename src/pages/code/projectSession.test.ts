import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearInterruptedDraft, keepInterruptedDraft, projectScope, recoverProject, type RemoteProject,
} from "./projectSession";

const session = vi.hoisted(() => ({ user: { id: "owner" }, school: { hub_school_id: "school" }, token: "session" }));
vi.mock("@/_base/stores/authStore", () => ({ useAuthStore: { getState: () => session } }));
vi.mock("@/_base/utils/tokenManager", () => ({ cookieManager: { getToken: () => session.token } }));

describe("recuperação após troca de sessão", () => {
  const key = projectScope("pasta", "id").key;
  const project: RemoteProject = {
    kind: "sb3", id: "id", name: "teste", mode: "upload", bytes: new ArrayBuffer(1), writableRevision: 2,
  };
  const bytes = new ArrayBuffer(4);
  const file = Object.assign(new Blob(), { arrayBuffer: async () => bytes });
  const signal = new AbortController().signal;
  afterEach(() => {
    clearInterruptedDraft(key);
    session.school.hub_school_id = "school";
    session.user.id = "owner";
    session.token = "session";
  });

  it("isola conta, escola, pasta, projeto e motor", async () => {
    const original = projectScope("pasta", "id");
    keepInterruptedDraft(key, "upload", 2, Promise.resolve(file));
    const palco = { ...project, mode: "palco" } as const;
    expect(await recoverProject(key, palco, signal)).toBe(palco);
    expect(await recoverProject(projectScope("outra", "id").key, project, signal)).toBe(project);
    expect(await recoverProject(projectScope("pasta", "outro").key, project, signal)).toBe(project);
    session.school.hub_school_id = "outra";
    expect(original.isCurrent()).toBe(false);
    expect(await recoverProject(projectScope("pasta", "id").key, project, signal)).toBe(project);
    session.school.hub_school_id = "school";
    session.user.id = "outro";
    expect(await recoverProject(projectScope("pasta", "id").key, project, signal)).toBe(project);
    session.user.id = "owner";
    session.token = "nova";
    const next = projectScope("pasta", "id");
    expect(original.isCurrent()).toBe(false);
    expect(next.isCurrent()).toBe(true);
    const result = await recoverProject(next.key, project, signal);
    expect(result).toMatchObject({ recovered: true, writableRevision: 2 });
    expect(result.kind === "sb3" && result.bytes).toBe(bytes);
  });

  it("preserva o rascunho apenas para exportação se a revisão mudou", async () => {
    keepInterruptedDraft(key, "upload", 1, Promise.resolve(file));
    const recovered = await recoverProject(key, project, signal);
    expect(recovered).toMatchObject({ recovered: true, writableRevision: undefined });
    clearInterruptedDraft(key);
    expect(await recoverProject(key, project, signal)).toBe(project);
  });

  it("mantém o arquivo remoto se a captura falhar ou a leitura for cancelada", async () => {
    keepInterruptedDraft(key, "upload", 2, Promise.reject(new Error()));
    expect(await recoverProject(key, project, signal)).toBe(project);
    keepInterruptedDraft(key, "upload", 2, Promise.resolve(file));
    const cancel = new AbortController();
    const reading = recoverProject(key, project, cancel.signal);
    cancel.abort();
    expect(await reading).toBe(project);
  });
});
