import { ICodeProject } from '../../interfaces/codeProject/IProject';
import { api } from '@/_base/classes/api';

type FuncType = (id: string, signal?: AbortSignal) => Promise<ICodeProject>;

export const getCodeProject: FuncType = async (id, signal) => {
  const { data } = await api.get(`code/project/${encodeURIComponent(id)}`, { signal });
  return data;
};
