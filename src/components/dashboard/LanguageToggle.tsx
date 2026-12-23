import { useState } from 'react';
import { language, setLanguage, type Language } from '@/i18n';

const OPTIONS: { value: Language; label: string }[] = [
  { value: 'pt', label: 'PT-BR' },
  { value: 'en', label: 'EN-US' },
];

// Changing the language reloads the page, so the thumb gets time to slide first.
const SLIDE_MS = 180;

const LanguageToggle = () => {
  const [selected, setSelected] = useState<Language>(language);
  const isEnglish = selected === 'en';
  const label = language === 'en' ? 'Switch to Portuguese' : 'Mudar para inglês';

  const handleToggle = () => {
    if (selected !== language) return;
    const next: Language = isEnglish ? 'pt' : 'en';
    setSelected(next);
    window.setTimeout(() => setLanguage(next), SLIDE_MS);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isEnglish}
      aria-label={label}
      title={label}
      onClick={handleToggle}
      className="group flex h-10 shrink-0 items-center rounded-full focus-visible:outline-none"
    >
      <span className="relative grid h-8 grid-cols-2 items-center rounded-full border border-border/60 bg-muted p-0.5 transition-colors group-hover:border-primary/40 group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-background">
        <span
          aria-hidden="true"
          className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-primary shadow-sm transition-transform duration-200 ${
            isEnglish ? 'translate-x-full' : 'translate-x-0'
          }`}
        />
        {OPTIONS.map(({ value, label: text }) => (
          <span
            key={value}
            className={`relative whitespace-nowrap px-1.5 text-center text-[10px] font-bold transition-colors duration-200 sm:text-[11px] lg:px-2.5 ${
              value === selected ? 'text-primary-foreground' : 'text-muted-foreground'
            }`}
          >
            {text}
          </span>
        ))}
      </span>
    </button>
  );
};

export default LanguageToggle;
