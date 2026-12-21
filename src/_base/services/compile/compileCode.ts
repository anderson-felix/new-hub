import { api } from '@/_base/classes/api';
import { BoardFqbn } from '../../interfaces/boards/IBoard';
import { ICompiledCode } from '../../interfaces/code/ICode';

interface IParams {
  board_fqbn: BoardFqbn;
  code: string;
}

type FuncType = (params: IParams, signal?: AbortSignal) => Promise<ICompiledCode>;

export const compileCode: FuncType = async (params, signal) => {
  const response = await api.post('/code/compile', params, {signal, timeout: 60000});
  return response.data;
};
