import { afterEach, describe, expect, it, vi } from "vitest";
import { readProject } from "./readProject";

const getCodeProject = vi.hoisted(() => vi.fn());
vi.mock("@/_base/services/codeProject", () => ({ getCodeProject }));
vi.mock("@/_base/classes/api", () => ({ api: {} }));

describe("abertura de rascunhos SB3", () => {
  const draft = { engineMode: "upload", sb3Revision: 0, sb3Key: null };
  const signal = new AbortController().signal;
  const read = (metadata: object, user: string) => {
    getCodeProject.mockResolvedValueOnce({ id: "id", folder_id: "folder", folder: { hub_user_id: "owner" }, metadata });
    return readProject("folder", "id", signal, user);
  };
  afterEach(() => { vi.unstubAllGlobals(); });

  it("abre o modelo para o dono sem conceder escrita em uma API antiga", async () => {
    const bytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04]).buffer;
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, arrayBuffer: async () => bytes })));
    expect(await read(draft, "owner")).toMatchObject({
      kind: "sb3", mode: "upload", writableRevision: undefined, exportOnlyDraft: true,
    });
    expect(await read({ ...draft, sb3CanWrite: true, sb3StorageAvailable: false }, "owner")).toMatchObject({
      writableRevision: undefined, exportOnlyDraft: true,
    });
    expect(await read({ ...draft, sb3CanWrite: true }, "owner")).toMatchObject({
      writableRevision: 0, exportOnlyDraft: false,
    });
  });

  it("respeita a recusa do servidor e não abre o modelo para terceiros", async () => {
    const fetchFile = vi.fn();
    vi.stubGlobal("fetch", fetchFile);
    await expect(read(draft, "other")).rejects.toThrow(/proprietário/);
    await expect(read({ ...draft, sb3CanWrite: false }, "owner")).rejects.toThrow(/proprietário/);
    await expect(read({ ...draft, sb3Revision: 1 }, "owner")).rejects.toThrow(/link/);
    expect(fetchFile).not.toHaveBeenCalled();
  });
});
