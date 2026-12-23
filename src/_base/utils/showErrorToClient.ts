import { toast as sonnerToast } from 'sonner';
import { t } from '@/i18n';

export interface ToastErrorOptions {
  title?: string;
  description?: string;
  status?: string;
  variant?: string;
  [key: string]: any;
}

export const showErrorToClient = (
  error: any,
  toast?: ((data: ToastErrorOptions) => void) | any
) => {
  const message: string =
    error?.response?.data?.response?.message ||
    error?.response?.data?.validation?.body?.message ||
    error?.response?.data?.message ||
    error?.response?.message ||
    error?.message ||
    t('Ocorreu um erro');

  if (typeof toast === 'function') {
    toast({
      status: 'error',
      title: String(message) || t('Erro'),
      description: String(message) || t('Erro'),
      variant: 'destructive',
    });
  } else {
    sonnerToast.error(String(message) || t('Erro inesperado'));
  }
};
