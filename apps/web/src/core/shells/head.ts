import { useEffect } from 'react';

/** Sets the tab title and favicon for a shell: the app shell must look like a plain notes page (FR-1.2). */
export function useHead(title: string, icon: string) {
  useEffect(() => {
    document.title = title;
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = icon;
  }, [title, icon]);
}
