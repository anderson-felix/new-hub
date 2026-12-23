import { Languages } from 'lucide-react';
import { language, setLanguage } from '@/i18n';

const LanguageToggle = () => {
  const next = language === 'en' ? 'pt' : 'en';
  const label = next === 'en' ? 'Mudar para inglês' : 'Switch to Portuguese';

  return (
    <button
      type="button"
      onClick={() => setLanguage(next)}
      className="flex items-center gap-1.5 p-2 rounded-xl hover:bg-accent transition-colors"
      title={label}
      aria-label={label}
    >
      <Languages className="w-5 h-5 text-foreground" />
      <span className="text-xs font-bold text-foreground uppercase">{language}</span>
    </button>
  );
};

export default LanguageToggle;
