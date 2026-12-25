import {
  CATEGORY_LABELS,
  LOOP_CATEGORIES,
  LOOP_PRIORITIES,
  PRIORITY_LABELS,
  type LoopCategory,
  type LoopFilterStatus,
  type LoopPriority,
  type LoopSortBy,
} from '../../shared/types.js';

interface FilterBarProps {
  search: string;
  status: LoopFilterStatus;
  category: LoopCategory | 'all';
  priority: LoopPriority | 'all';
  sort: LoopSortBy;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: LoopFilterStatus) => void;
  onCategoryChange: (value: LoopCategory | 'all') => void;
  onPriorityChange: (value: LoopPriority | 'all') => void;
  onSortChange: (value: LoopSortBy) => void;
  onReset: () => void;
}

const STATUS_OPTIONS: { value: LoopFilterStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
  { value: 'all', label: 'All' },
];

export function FilterBar({
  search,
  status,
  category,
  priority,
  sort,
  onSearchChange,
  onStatusChange,
  onCategoryChange,
  onPriorityChange,
  onSortChange,
  onReset,
}: FilterBarProps) {
  const hasNonDefaultFilters =
    search.trim().length > 0 ||
    status !== 'active' ||
    category !== 'all' ||
    priority !== 'all' ||
    sort !== 'priority';

  return (
    <section className="filter-panel" aria-label="Filter and sort loops">
      <div className="status-tabs" role="group" aria-label="Filter by status">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className="status-tab"
            aria-pressed={status === opt.value}
            onClick={() => onStatusChange(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="filter-controls">
        <div className="field search-field">
          <label htmlFor="loop-search" className="field-label">
            Search
          </label>
          <div className="search-wrap">
            <input
              id="loop-search"
              type="search"
              className="input"
              placeholder="Search by title, description, or category..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {search.length > 0 && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => onSearchChange('')}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="field">
          <label htmlFor="loop-category-filter" className="field-label">
            Category
          </label>
          <select
            id="loop-category-filter"
            className="select"
            value={category}
            onChange={(e) =>
              onCategoryChange(e.target.value as LoopCategory | 'all')
            }
          >
            <option value="all">All categories</option>
            {LOOP_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="loop-priority-filter" className="field-label">
            Priority
          </label>
          <select
            id="loop-priority-filter"
            className="select"
            value={priority}
            onChange={(e) =>
              onPriorityChange(e.target.value as LoopPriority | 'all')
            }
          >
            <option value="all">All priorities</option>
            {LOOP_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="loop-sort" className="field-label">
            Sort by
          </label>
          <select
            id="loop-sort"
            className="select"
            value={sort}
            onChange={(e) => onSortChange(e.target.value as LoopSortBy)}
          >
            <option value="priority">Priority &amp; Due</option>
            <option value="streak">Highest Streak</option>
            <option value="updated">Recently Updated</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>

        {hasNonDefaultFilters && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onReset}
          >
            Reset
          </button>
        )}
      </div>
    </section>
  );
}
