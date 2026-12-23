import { t } from '@/i18n';
export const LoadingEditor = () => (
  <div className="flex-1 flex items-center justify-center bg-[#f8fafc]">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 border-4 border-[#4483ff] border-t-transparent rounded-full animate-spin"></div>
      <span className="text-slate-500 font-medium">{t('Carregando Editor...')}</span>
    </div>
  </div>
);
