import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createProjectWriter } from "./projectFile";

const post = vi.hoisted(() => vi.fn());
vi.mock("@/_base/classes/api", () => ({ api: { post } }));

describe("gravação do SB3", () => {
  const snapshot = vi.fn(async () => new Blob(["sb3"]));
  const put = vi.fn();
  const signal = new AbortController().signal;
  const signed = { data: { url: "https://storage.example/file", uploadId: "arquivo" } };

  beforeEach(() => {
    post.mockReset().mockResolvedValueOnce(signed);
    snapshot.mockClear();
    vi.stubGlobal("fetch", put.mockReset().mockResolvedValue({ ok: true }));
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("reconcilia a revisão antiga antes de enviar edições posteriores", async () => {
    const save = createProjectWriter("id", () => true);
    const lost = { isAxiosError: true };
    post.mockRejectedValueOnce(lost).mockRejectedValueOnce(lost).mockResolvedValueOnce({ data: { revision: 4 } });
    await expect(save(3, 8, snapshot, signal)).rejects.toThrow(/confirmar/);
    expect(post).toHaveBeenCalledTimes(3);
    await expect(save(3, 9, snapshot, signal)).resolves.toEqual({ revision: 4, change: 8 });
    expect(snapshot).toHaveBeenCalledTimes(1);
    expect(put).toHaveBeenCalledTimes(1);
    expect(post.mock.calls.slice(1).map(call => call[1])).toEqual(
      Array(3).fill({ revision: 3, uploadId: "arquivo", size: 3 }),
    );
    post.mockResolvedValueOnce(signed).mockResolvedValueOnce({ data: { revision: 5 } });
    await expect(save(4, 9, snapshot, signal)).resolves.toEqual({ revision: 5, change: 9 });
    expect(put).toHaveBeenCalledTimes(2);
  });

  it("interrompe antes da confirmação quando a sessão muda durante o envio", async () => {
    let current = true;
    const save = createProjectWriter("id", () => current);
    put.mockImplementationOnce(async () => {
      current = false;
      return { ok: true };
    });
    await expect(save(0, 1, snapshot, signal)).rejects.toThrow();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("recusa a confirmação de uma revisão inesperada", async () => {
    post.mockResolvedValueOnce({ data: { revision: 3 } });
    const save = createProjectWriter("id", () => true);
    await expect(save(0, 1, snapshot, signal)).rejects.toThrow(/confirmar/);
  });
});
