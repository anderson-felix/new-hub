import { t } from '@/i18n';

export type FuncType = (grade: string) => string;

export const formatClassGrade: FuncType = (grade: string) =>
  isNaN(parseInt(grade)) ? `${grade}` : grade.toUpperCase().endsWith(`EM`) ? t('{0}º ANO E.M.', parseInt(grade)) : t('{0}º ANO', grade);
