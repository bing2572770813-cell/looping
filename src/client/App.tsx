import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateCurrentStreak,
  computeSummaryStats,
  filterAndSortLoops,
  getLocalIsoDate,
} from '../shared/streaks.js';
import type {
  CreateLoopInput,
  Loop,
  LoopCategory,
  LoopFilterStatus,
  LoopPriority,
  LoopSortBy,
} from '../shared/types.js';
import {
  createLoop,
  deleteLoop,
  fetchLoops,
  toggleLoopCheckIn,
  updateLoop,
} from './api.js';
import { FilterBar } from './components/FilterBar.js';
import { LoopCard } from './components/LoopCard.js';
import { LoopModal } from './components/LoopModal.js';
import { StatsGrid } from './components/StatsGrid.js';

function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function App() {
  const [referenceDate] = useState<string>(() => getLocalIsoDate());
  const [allLoops, setAllLoops] = useState<Loop[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');

  // Filter & sort state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LoopFilterStatus>('active');
  const [categoryFilter, setCategoryFilter] = useState<LoopCategory | 'all'>(
    'all',
  );
  const [priorityFilter, setPriorityFilter] = useState<LoopPriority | 'all'>(
    'all',
  );
  const [sortBy, setSortBy] = useState<LoopSortBy>('priority');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLoop, setEditingLoop] = useState<Loop | null>(null);
  const [submittingModal, setSubmittingModal] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const statusTimeoutRef = useRef<number | null>(null);

  const announce = useCallback((message: string) => {
    setStatusMessage(message);
    if (statusTimeoutRef.current !== null) {
      window.clearTimeout(statusTimeoutRef.current);
    }
    statusTimeoutRef.current = window.setTimeout(() => {
      setStatusMessage('');
    }, 4000);
  }, []);

  const loadLoops = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchLoops({ status: 'all', date: referenceDate });
      setAllLoops(data.loops);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load loops right now.',
      );
    } finally {
      setLoading(false);
    }
  }, [referenceDate]);

  useEffect(() => {
    void loadLoops();
    return () => {
      if (statusTimeoutRef.current !== null) {
        window.clearTimeout(statusTimeoutRef.current);
      }
    };
  }, [loadLoops]);

  const stats = useMemo(
    () => computeSummaryStats(allLoops, referenceDate),
    [allLoops, referenceDate],
  );

  const visibleLoops = useMemo(
    () =>
      filterAndSortLoops(
        allLoops,
        {
          search,
          status: statusFilter,
          category: categoryFilter,
          priority: priorityFilter,
          sort: sortBy,
        },
        referenceDate,
      ),
    [
      allLoops,
      search,
      statusFilter,
      categoryFilter,
      priorityFilter,
      sortBy,
      referenceDate,
    ],
  );

  const handleOpenCreate = () => {
    setEditingLoop(null);
    setModalError(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (loop: Loop) => {
    setEditingLoop(loop);
    setModalError(null);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingLoop(null);
    setModalError(null);
  };

  const handleModalSubmit = async (input: CreateLoopInput) => {
    setSubmittingModal(true);
    setModalError(null);
    try {
      if (editingLoop) {
        const updated = await updateLoop(editingLoop.id, input);
        setAllLoops((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
        announce(`Updated "${updated.title}".`);
      } else {
        const created = await createLoop(input);
        setAllLoops((prev) => [created, ...prev]);
        announce(`Created "${created.title}".`);
      }
      handleCloseModal();
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : 'Failed to save loop.',
      );
    } finally {
      setSubmittingModal(false);
    }
  };

  const handleToggleCheckIn = async (loop: Loop) => {
    setBusyId(loop.id);
    setError(null);
    try {
      const result = await toggleLoopCheckIn(loop.id, referenceDate);
      setAllLoops((prev) =>
        prev.map((item) => (item.id === result.loop.id ? result.loop : item)),
      );
      const streak = calculateCurrentStreak(result.loop, referenceDate);
      if (result.completed) {
        announce(
          `Checked in "${result.loop.title}" — ${streak} ${result.loop.cadence === 'weekly' ? 'week' : 'day'} streak.`,
        );
      } else {
        announce(`Removed check-in for "${result.loop.title}".`);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update check-in.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleArchiveToggle = async (loop: Loop) => {
    setBusyId(loop.id);
    setError(null);
    try {
      const updated = await updateLoop(loop.id, { archived: !loop.archived });
      setAllLoops((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      announce(
        updated.archived
          ? `Archived "${updated.title}".`
          : `Restored "${updated.title}".`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update loop status.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (loop: Loop) => {
    setBusyId(loop.id);
    setError(null);
    try {
      await deleteLoop(loop.id);
      setAllLoops((prev) => prev.filter((item) => item.id !== loop.id));
      announce(`Deleted "${loop.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete loop.');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('active');
    setCategoryFilter('all');
    setPriorityFilter('all');
    setSortBy('priority');
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="app-header">
        <div className="container header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M17 2l4 4-4 4" />
                <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                <path d="M7 22l-4-4 4-4" />
                <path d="M21 13v1a4 4 0 0 1-4 4H3" />
              </svg>
            </div>
            <div>
              <h1 className="brand-title">Looping</h1>
              <p className="brand-subtitle">
                Habit &amp; Workflow Loop Tracker
              </p>
            </div>
          </div>

          <div className="header-actions">
            <span className="date-pill" aria-label={`Today is ${referenceDate}`}>
              {formatDisplayDate(referenceDate)}
            </span>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenCreate}
            >
              + New Loop
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="main-content">
        <div className="container">
          {error && (
            <div className="error-banner" role="alert">
              <span>{error}</span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void loadLoops()}
              >
                Retry
              </button>
            </div>
          )}

          <StatsGrid stats={stats} />

          <FilterBar
            search={search}
            status={statusFilter}
            category={categoryFilter}
            priority={priorityFilter}
            sort={sortBy}
            onSearchChange={setSearch}
            onStatusChange={setStatusFilter}
            onCategoryChange={setCategoryFilter}
            onPriorityChange={setPriorityFilter}
            onSortChange={setSortBy}
            onReset={handleResetFilters}
          />

          <section aria-labelledby="loops-heading">
            <div className="loops-header">
              <h2 id="loops-heading" className="section-heading">
                Your Loops
              </h2>
              <span className="loops-count">
                {visibleLoops.length}{' '}
                {visibleLoops.length === 1 ? 'loop' : 'loops'} shown
              </span>
            </div>

            {loading ? (
              <div className="empty-state" role="status">
                <p>Loading your loops...</p>
              </div>
            ) : visibleLoops.length === 0 ? (
              <div className="empty-state">
                <h3>No loops match this view</h3>
                <p>
                  {allLoops.length === 0
                    ? 'Create your first recurring workflow loop or daily habit to start building streaks.'
                    : 'Try adjusting your search or filter settings, or create a new loop.'}
                </p>
                <div
                  style={{
                    display: 'inline-flex',
                    gap: '10px',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                  }}
                >
                  {allLoops.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleResetFilters}
                    >
                      Reset Filters
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleOpenCreate}
                  >
                    + New Loop
                  </button>
                </div>
              </div>
            ) : (
              <ul className="loops-list">
                {visibleLoops.map((loop) => (
                  <LoopCard
                    key={loop.id}
                    loop={loop}
                    referenceDate={referenceDate}
                    busy={busyId === loop.id}
                    onToggle={handleToggleCheckIn}
                    onEdit={handleOpenEdit}
                    onArchiveToggle={handleArchiveToggle}
                    onDelete={handleDelete}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>

      <footer className="app-footer">
        <div className="container footer-inner">
          <span>Looping — Consistent habits &amp; engineering workflows</span>
          <span>Local atomic JSON persistence</span>
        </div>
      </footer>

      <LoopModal
        open={modalOpen}
        editingLoop={editingLoop}
        submitting={submittingModal}
        serverError={modalError}
        onClose={handleCloseModal}
        onSubmit={handleModalSubmit}
      />

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={statusMessage ? 'toast-status' : 'sr-only'}
      >
        {statusMessage}
      </div>
    </div>
  );
}
