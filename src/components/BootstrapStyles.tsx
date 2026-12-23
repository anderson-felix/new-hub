import { ReactNode, useLayoutEffect } from 'react';

/**
 * O Bootstrap redefine com !important classes que o Tailwind também usa (p-5, mb-4, gap-3...).
 * Ele fica desligado no index.html e só vale nas telas que dependem dele, como o editor de código.
 */
const BootstrapStyles = ({ children }: { children: ReactNode }) => {
  useLayoutEffect(() => {
    const link = document.getElementById('bootstrap-css') as HTMLLinkElement | null;
    if (!link) return;
    link.media = 'all';
    return () => {
      link.media = 'not all';
    };
  }, []);

  return <>{children}</>;
};

export default BootstrapStyles;
