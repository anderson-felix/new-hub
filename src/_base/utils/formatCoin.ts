import { locale } from '@/i18n';
type FuncType = (value?: string | number | null) => string;

export const formatCoin: FuncType = (value) => Number(value || 0).toLocaleString(locale, { style: 'currency', currency: 'BRL' });
