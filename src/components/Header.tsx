import type { ThemeMode } from '../types/tool';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
}

export function Header({
  theme,
  onToggleTheme,
  mobileMenuOpen,
  onToggleMobileMenu,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-left">
        <button
          type="button"
          className="btn btn-ghost mobile-menu-btn"
          onClick={onToggleMobileMenu}
          aria-expanded={mobileMenuOpen}
          aria-controls="tool-sidebar"
          aria-label={mobileMenuOpen ? 'Close tool navigation' : 'Open tool navigation'}
        >
          <span aria-hidden="true">{mobileMenuOpen ? '✕' : '☰'}</span>
        </button>

        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            LT
          </span>
          <div>
            <h1 className="brand-title">Looping Toolbox</h1>
            <p className="brand-subtitle">Privacy-first developer &amp; productivity micro-tools</p>
          </div>
        </div>
      </div>

      <div className="header-right">
        <span
          className="privacy-pill"
          title="All processing happens 100% locally in your browser. Zero data is sent to any server."
        >
          <span className="privacy-dot" aria-hidden="true" />
          100% Client-Side
        </span>

        <button
          type="button"
          className="btn btn-secondary theme-toggle"
          onClick={onToggleTheme}
          aria-pressed={theme === 'dark'}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>
    </header>
  );
}
