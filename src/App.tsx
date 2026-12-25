import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { LiveAnnouncer } from './components/LiveAnnouncer';
import { Sidebar } from './components/Sidebar';
import { useLocalStorage } from './hooks/useLocalStorage';
import { getToolById, TOOL_REGISTRY } from './registry/toolRegistry';
import type { ThemeMode, ToolId } from './types/tool';

function getInitialTheme(): ThemeMode {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export default function App() {
  const [theme, setTheme] = useLocalStorage<ThemeMode>(
    'looping.toolbox.theme',
    getInitialTheme,
  );
  const [pinnedIds, setPinnedIds] = useLocalStorage<ToolId[]>(
    'looping.toolbox.pinned',
    ['json-formatter-diff'],
  );
  const [activeToolId, setActiveToolId] = useLocalStorage<ToolId>(
    'looping.toolbox.activeTool',
    'json-formatter-diff',
  );

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>('');

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const activeTool = getToolById(activeToolId);
  const ActiveComponent = activeTool.component;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const announce = useCallback((message: string) => {
    setAnnouncement('');
    window.requestAnimationFrame(() => {
      setAnnouncement(message);
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setMobileMenuOpen(true);
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (event.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleToggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    announce(`Switched to ${next} theme.`);
  };

  const handleSelectTool = (id: ToolId) => {
    setActiveToolId(id);
    setMobileMenuOpen(false);
    const selected = getToolById(id);
    announce(`Opened ${selected.name}.`);
  };

  const handleTogglePin = (id: ToolId) => {
    const target = getToolById(id);
    const alreadyPinned = pinnedIds.includes(id);
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    announce(
      alreadyPinned
        ? `Unpinned ${target.name} from favorites.`
        : `Pinned ${target.name} to favorites.`,
    );
  };

  return (
    <div className="app-root">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Header
        theme={theme}
        onToggleTheme={handleToggleTheme}
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen((open) => !open)}
      />

      <div className="workbench-layout">
        <Sidebar
          tools={TOOL_REGISTRY}
          activeToolId={activeTool.id}
          pinnedIds={pinnedIds}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectTool={handleSelectTool}
          onTogglePin={handleTogglePin}
          searchInputRef={searchInputRef}
          mobileOpen={mobileMenuOpen}
        />

        {mobileMenuOpen && (
          <div
            className="mobile-backdrop"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        <main id="main-content" className="main-workspace" tabIndex={-1}>
          <Suspense
            fallback={
              <div className="loading-card" role="status">
                Loading {activeTool.name}...
              </div>
            }
          >
            <ActiveComponent
              onAnnounce={announce}
              isPinned={pinnedIds.includes(activeTool.id)}
              onTogglePin={() => handleTogglePin(activeTool.id)}
            />
          </Suspense>
        </main>
      </div>

      <LiveAnnouncer message={announcement} />
    </div>
  );
}
