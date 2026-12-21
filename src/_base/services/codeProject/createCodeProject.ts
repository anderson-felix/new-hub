import { ICreateProjectParams } from '@/_base/interfaces/codeProject/ICreateProjectParams';
import { ICodeProject } from '../../interfaces/codeProject/IProject';
import { api } from '@/_base/classes/api';
import { isAxiosError } from 'axios';

type FuncType = (params: ICreateProjectParams) => Promise<ICodeProject>;

export const createCodeProject: FuncType = async (params) => {
  const { data } = await api.post('code/project', params);
  return data;
};

type EngineMode = NonNullable<ICreateProjectParams['engineMode']>;
type CreatedDraft = {
  id: string;
  folder_id: string;
  metadata?: { engineMode: EngineMode; sb3Revision: number; sb3Key: string | null };
};

// Only the old Celebrate schema rejects this field before calling the controller.
// A timeout, a lost response or any other failure could already have created a record.
function rejectsEngineMode(error: unknown) {
  if (!isAxiosError(error) || error.response?.status !== 400) return false;
  const body = error.response.data?.validation?.body;
  return body?.keys?.length === 1 && body.keys[0] === 'engineMode' &&
    body.message === '"engineMode" is not allowed';
}

export async function createSb3Project(folderId: string, name: string, engineMode: EngineMode, signal: AbortSignal) {
  const base = { name, folder_id: folderId, private: true };
  const options = { signal, timeout: 20000 };
  const { data } = await api.post<CreatedDraft>('code/project', { ...base, engineMode }, options)
    .catch(error => {
      if (signal.aborted || !rejectsEngineMode(error)) throw error;
      // Pre-SB3 servers persist metadata unchanged. This is the exact empty draft
      // the new API can sign on first save after the server is upgraded.
      return api.post<CreatedDraft>('code/project', {
        ...base,
        metadata: { engineMode, sb3Revision: 0, sb3Key: null },
      }, options);
    });
  if (!data?.id || data.folder_id !== folderId || data.metadata?.engineMode !== engineMode ||
      data.metadata.sb3Revision !== 0 || data.metadata.sb3Key !== null) return null;
  return data.id;
}
