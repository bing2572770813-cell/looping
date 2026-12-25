import type { ReactNode } from 'react';
import { useClipboard } from '../hooks/useClipboard';

interface CopyButtonProps {
  text: string;
  label?: string;
  buttonText?: string;
  onAnnounce: (message: string) => void;
  className?: string;
  disabled?: boolean;
  icon?: ReactNode;
}

export function CopyButton({
  text,
  label = 'output',
  buttonText = 'Copy',
  onAnnounce,
  className = '',
  disabled = false,
}: CopyButtonProps) {
  const { copy, copiedKey } = useClipboard(onAnnounce);
  const isCopied = copiedKey === 'btn';

  return (
    <button
      type="button"
      className={`btn btn-secondary btn-sm ${isCopied ? 'btn-copied' : ''} ${className}`.trim()}
      onClick={() => {
        void copy(text, label, 'btn');
      }}
      disabled={disabled || !text}
      aria-label={`Copy ${label} to clipboard`}
    >
      {isCopied ? 'Copied' : buttonText}
    </button>
  );
}
