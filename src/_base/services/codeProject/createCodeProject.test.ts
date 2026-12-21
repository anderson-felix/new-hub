import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSb3Project } from "./createCodeProject";

const post = vi.hoisted(() => vi.fn());
vi.mock("@/_base/classes/api", () => ({ api: { post } }));

const base = { name: "Projeto", folder_id: "folder", private: true };
const rejected = {
  isAxiosError: true,
  response: { status: 400, data: { validation: { body: { keys: ["engineMode"], message: '"engineMode" is not allowed' } } } },
};
const signal = new AbortController().signal;

describe("criação de projetos SB3", () => {
  beforeEach(() => { post.mockReset(); });

  it.each(["upload", "palco"] as const)("usa um POST no servidor atualizado para %s", async engineMode => {
    const metadata = { engineMode, sb3Revision: 0, sb3Key: null };
    post.mockResolvedValueOnce({ data: { ...base, id: "id", metadata } });
    expect(await createSb3Project("folder", "Projeto", engineMode, signal)).toBe("id");
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][1]).toEqual({ ...base, engineMode });
  });

  it("só muda para metadata se a validação recusar explicitamente engineMode", async () => {
    const metadata = { engineMode: "palco", sb3Revision: 0, sb3Key: null };
    post.mockRejectedValueOnce(rejected).mockResolvedValueOnce({ data: { ...base, id: "id", metadata } });
    expect(await createSb3Project("folder", "Projeto", "palco", signal)).toBe("id");
    expect(post.mock.calls[1][1]).toEqual({ ...base, metadata });
  });

  it.each([
    { isAxiosError: true },
    { isAxiosError: true, response: { status: 503 } },
    { isAxiosError: true, response: { status: 403 } },
    { isAxiosError: true, response: { status: 400, data: { validation: { body: { keys: ["engineMode"] } } } } },
  ])("não repete o pedido em falhas de rede, serviço, permissão ou outra validação", async error => {
    post.mockRejectedValueOnce(error);
    await expect(createSb3Project("folder", "Projeto", "upload", signal)).rejects.toBe(error);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("não abre o editor anterior se o servidor omitir os dados do SB3", async () => {
    post.mockResolvedValueOnce({ data: { ...base, id: "id" } });
    expect(await createSb3Project("folder", "Projeto", "upload", signal)).toBeNull();
    expect(post).toHaveBeenCalledTimes(1);
  });
});
