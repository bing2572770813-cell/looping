import type { ReactNode } from 'react';

interface ToolShellProps {
  title: string;
  description: string;
  isPinned: boolean;
  onTogglePin: () => void;
  onLoadSample: () => void;
  onClear?: () => void;
  extraActions?: ReactNode;
  children: ReactNode;
}

export function ToolShell({
  title,
  description,
  isPinned,
  onTogglePin,
  onLoadSample,
  onClear,
  extraActions,
  children,
}: ToolShellProps) {
  return (
    <section className="tool-shell" aria-labelledby="active-tool-heading">
      <div className="tool-header">
        <div className="tool-header-text">
          <h2 id="active-tool-heading" className="tool-title">
            {title}
          </h2>
          <p className="tool-description">{description}</p>
        </div>
        <div className="tool-header-actions">
          {extraActions}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onLoadSample}
          >
            Load Sample
          </button>
          {onClear && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClear}
            >
              Clear
            </button>
          )}
          <button
            type="button"
            className={`btn btn-secondary btn-sm ${isPinned ? 'btn-pinned' : ''}`}
            onClick={onTogglePin}
            aria-pressed={isPinned}
          >
            <span aria-hidden="true">{isPinned ? '★' : '☆'}</span>
            <span>{isPinned ? 'Pinned' : 'Pin'}</span>
          </button>
        </div>
      </div>

      <div className="tool-body">{children}</div>
    </section>
  );
}
