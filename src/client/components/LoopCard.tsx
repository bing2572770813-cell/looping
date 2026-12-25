import { useState } from 'react';
import {
  calculateCompletionRate,
  calculateCurrentStreak,
  calculateLongestStreak,
  getRecentDays,
  isCompletedForCurrentPeriod,
} from '../../shared/streaks.js';
import {
  CADENCE_LABELS,
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  type Loop,
} from '../../shared/types.js';

interface LoopCardProps {
  loop: Loop;
  referenceDate: string;
  busy: boolean;
  onToggle: (loop: Loop) => void;
  onEdit: (loop: Loop) => void;
  onArchiveToggle: (loop: Loop) => void;
  onDelete: (loop: Loop) => void;
}

export function LoopCard({
  loop,
  referenceDate,
  busy,
  onToggle,
  onEdit,
  onArchiveToggle,
  onDelete,
}: LoopCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const completed = isCompletedForCurrentPeriod(loop, referenceDate);
  const currentStreak = calculateCurrentStreak(loop, referenceDate);
  const longestStreak = calculateLongestStreak(loop);
  const completionRate = calculateCompletionRate(loop, referenceDate);
  const recentDays = getRecentDays(referenceDate, 7);
  const checkInSet = new Set(loop.checkIns);
  const streakUnit = loop.cadence === 'weekly' ? 'wk' : 'd';

  const cardClassName = [
    'loop-card',
    completed && !loop.archived ? 'is-completed' : '',
    loop.archived ? 'is-archived' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <li className={cardClassName} data-testid={`loop-card-${loop.id}`}>
      <button
        type="button"
        className="checkin-btn"
        aria-pressed={completed}
        disabled={busy || loop.archived}
        aria-label={
          completed
            ? `Unmark "${loop.title}" as complete`
            : `Mark "${loop.title}" as complete`
        }
        title={
          loop.archived
            ? 'Restore loop to check in'
            : completed
              ? 'Completed — click to undo'
              : 'Click to check in'
        }
        onClick={() => onToggle(loop)}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </button>

      <div className="loop-body">
        <div className="loop-top-row">
          <div>
            <h3 className="loop-title">{loop.title}</h3>
            {loop.description && (
              <p className="loop-description">{loop.description}</p>
            )}
          </div>

          <div className="badge-row">
            <span className="badge badge-category">
              {CATEGORY_LABELS[loop.category]}
            </span>
            <span className="badge badge-cadence">
              {CADENCE_LABELS[loop.cadence]}
            </span>
            <span className={`badge badge-priority-${loop.priority}`}>
              {PRIORITY_LABELS[loop.priority]}
            </span>
            {loop.archived && (
              <span className="badge badge-archived">Archived</span>
            )}
          </div>
        </div>

        <div className="loop-metrics">
          <div className="metrics-left">
            <div className="streak-chip">
              <span>
                Streak: {currentStreak}
                {streakUnit}
              </span>
              <span className="streak-best">
                Best: {longestStreak}
                {streakUnit}
              </span>
            </div>

            <div
              className="week-dots"
              aria-label={`Last 7 days activity: ${recentDays.filter((d) => checkInSet.has(d)).length} of 7 days checked in`}
            >
              {recentDays.map((day) => {
                const checked = checkInSet.has(day);
                const isToday = day === referenceDate;
                return (
                  <span
                    key={day}
                    className={[
                      'week-dot',
                      checked ? 'is-checked' : '',
                      isToday ? 'is-today' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    title={`${day}: ${checked ? 'Completed' : 'Not checked in'}`}
                    aria-hidden="true"
                  />
                );
              })}
            </div>

            <div className="rate-block">
              <div
                className="rate-bar"
                role="progressbar"
                aria-label={`${loop.title} completion rate`}
                aria-valuenow={completionRate}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="rate-bar-fill"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
              <span className="rate-text">{completionRate}%</span>
            </div>
          </div>

          <div className="loop-actions">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => onEdit(loop)}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => onArchiveToggle(loop)}
            >
              {loop.archived ? 'Restore' : 'Archive'}
            </button>
            {confirmingDelete ? (
              <>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={busy}
                  onClick={() => {
                    setConfirmingDelete(false);
                    onDelete(loop);
                  }}
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => setConfirmingDelete(false)}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-danger-ghost"
                disabled={busy}
                onClick={() => setConfirmingDelete(true)}
              >
                Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
