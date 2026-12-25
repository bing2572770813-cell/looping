import { useCallback, useState } from 'react';

export function useClipboard(onAnnounce?: (message: string) => void) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copy = useCallback(
    async (text: string, label = 'output', key = 'default'): Promise<boolean> => {
      if (!text) {
        onAnnounce?.(`Nothing to copy for ${label}.`);
        return false;
      }

      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = text;
          textarea.setAttribute('readonly', 'true');
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
        }

        setCopiedKey(key);
        onAnnounce?.(`Copied ${label} to clipboard.`);
        window.setTimeout(() => {
          setCopiedKey((current) => (current === key ? null : current));
        }, 1800);
        return true;
      } catch {
        onAnnounce?.(`Unable to copy ${label} to clipboard.`);
        return false;
      }
    },
    [onAnnounce],
  );

  return { copy, copiedKey };
}
