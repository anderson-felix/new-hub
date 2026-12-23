import { t } from '@/i18n';
type SchemaErrorType = 'REQUIRED_FIELD' | 'INVALID_FIELD' | 'EMAIL' | 'MININUM_LENGTH_SIX' | 'CODE_ERROR';

export const zodSchemaErrors: Record<SchemaErrorType, string> = {
  REQUIRED_FIELD: t('Campo obrigatório'),
  INVALID_FIELD: t('Campo inválido'),
  EMAIL: t('E-mail inválido'),
  MININUM_LENGTH_SIX: t('Mínimo de 6 caracteres'),
  CODE_ERROR: t('Código inválido'),
};
