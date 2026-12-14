import { useEffect } from 'react';

export const DEFAULT_TITLE = 'SSF Unit Hub | Kerala Unit Dashboards';

/** Sets document.title while the component is mounted; restores the default on unmount. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title;
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [title]);
}
