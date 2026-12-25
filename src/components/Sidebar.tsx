import type { RefObject } from 'react';
import type { ToolCategory, ToolDefinition, ToolId } from '../types/tool';

interface SidebarProps {
  tools: readonly ToolDefinition[];
  activeToolId: ToolId;
  pinnedIds: readonly ToolId[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelectTool: (id: ToolId) => void;
  onTogglePin: (id: ToolId) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  mobileOpen: boolean;
}

const CATEGORY_ORDER: readonly ToolCategory[] = [
  'JSON & Data',
  'Patterns',
  'Encoding & Time',
  'Text & Utilities',
];

export function Sidebar({
  tools,
  activeToolId,
  pinnedIds,
  searchQuery,
  onSearchChange,
  onSelectTool,
  onTogglePin,
  searchInputRef,
  mobileOpen,
}: SidebarProps) {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTools = tools.filter((tool) => {
    if (!normalizedQuery) return true;
    const haystack = [
      tool.name,
      tool.shortName,
      tool.category,
      tool.description,
      ...tool.keywords,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const pinnedTools = filteredTools.filter((t) => pinnedIds.includes(t.id));

  return (
    <nav
      id="tool-sidebar"
      className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}
      aria-label="Tool navigation"
    >
      <div className="sidebar-search">
        <label htmlFor="tool-search-input" className="sr-only">
          Search tools (Shortcut: Command or Control + K)
        </label>
        <div className="search-input-wrap">
          <input
            ref={searchInputRef}
            id="tool-search-input"
            type="search"
            className="search-input"
            placeholder="Search tools..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && searchQuery) {
                e.stopPropagation();
                onSearchChange('');
              }
            }}
            aria-keyshortcuts="Control+K Meta+K"
          />
          <kbd className="kbd-hint" aria-hidden="true">
            ⌘K
          </kbd>
        </div>
      </div>

      <div className="sidebar-scroll">
        {filteredTools.length === 0 ? (
          <div className="sidebar-empty" role="status">
            No tools match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <>
            {pinnedTools.length > 0 && (
              <section className="sidebar-section" aria-labelledby="sidebar-pinned-heading">
                <h2 id="sidebar-pinned-heading" className="sidebar-heading">
                  Pinned
                </h2>
                <ul className="tool-list">
                  {pinnedTools.map((tool) => (
                    <SidebarToolItem
                      key={`pinned-${tool.id}`}
                      tool={tool}
                      isActive={tool.id === activeToolId}
                      isPinned
                      onSelect={() => onSelectTool(tool.id)}
                      onTogglePin={() => onTogglePin(tool.id)}
                    />
                  ))}
                </ul>
              </section>
            )}

            {CATEGORY_ORDER.map((category) => {
              const categoryTools = filteredTools.filter((t) => t.category === category);
              if (categoryTools.length === 0) return null;
              const headingId = `cat-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
              return (
                <section key={category} className="sidebar-section" aria-labelledby={headingId}>
                  <h2 id={headingId} className="sidebar-heading">
                    {category}
                  </h2>
                  <ul className="tool-list">
                    {categoryTools.map((tool) => (
                      <SidebarToolItem
                        key={tool.id}
                        tool={tool}
                        isActive={tool.id === activeToolId}
                        isPinned={pinnedIds.includes(tool.id)}
                        onSelect={() => onSelectTool(tool.id)}
                        onTogglePin={() => onTogglePin(tool.id)}
                      />
                    ))}
                  </ul>
                </section>
              );
            })}
          </>
        )}
      </div>
    </nav>
  );
}

interface SidebarToolItemProps {
  tool: ToolDefinition;
  isActive: boolean;
  isPinned: boolean;
  onSelect: () => void;
  onTogglePin: () => void;
}

function SidebarToolItem({
  tool,
  isActive,
  isPinned,
  onSelect,
  onTogglePin,
}: SidebarToolItemProps) {
  return (
    <li className={`tool-list-item ${isActive ? 'is-active' : ''}`}>
      <button
        type="button"
        className="tool-nav-btn"
        onClick={onSelect}
        aria-current={isActive ? 'page' : undefined}
      >
        <span className="tool-badge" aria-hidden="true">
          {tool.badge}
        </span>
        <span className="tool-nav-name">{tool.shortName}</span>
      </button>
      <button
        type="button"
        className={`pin-btn ${isPinned ? 'is-pinned' : ''}`}
        onClick={onTogglePin}
        aria-pressed={isPinned}
        aria-label={isPinned ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
        title={isPinned ? 'Unpin tool' : 'Pin tool'}
      >
        <span aria-hidden="true">{isPinned ? '★' : '☆'}</span>
      </button>
    </li>
  );
}
