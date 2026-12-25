import type { LoopStats } from '../../shared/types.js';

interface StatsGridProps {
  stats: LoopStats;
}

export function StatsGrid({ stats }: StatsGridProps) {
  return (
    <section aria-labelledby="stats-heading">
      <h2 id="stats-heading" className="sr-only">
        Progress Summary
      </h2>
      <div className="stats-grid">
        <article className="stat-card">
          <span className="stat-label">Active Loops</span>
          <div className="stat-value-row">
            <span className="stat-value" data-testid="stat-active">
              {stats.totalActive}
            </span>
            {stats.archivedCount > 0 && (
              <span className="stat-sub">{stats.archivedCount} archived</span>
            )}
          </div>
        </article>

        <article className="stat-card">
          <span className="stat-label">Current Period</span>
          <div className="stat-value-row">
            <span className="stat-value" data-testid="stat-completed">
              {stats.completedCurrentPeriod}/{stats.totalActive}
            </span>
            <span className="stat-sub">{stats.completionPercentage}%</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Overall current period completion"
            aria-valuenow={stats.completionPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="progress-fill"
              style={{ width: `${stats.completionPercentage}%` }}
            />
          </div>
        </article>

        <article className="stat-card">
          <span className="stat-label">Best Active Streak</span>
          <div className="stat-value-row">
            <span className="stat-value" data-testid="stat-streak">
              {stats.bestCurrentStreak}
            </span>
            <span className="stat-sub">
              {stats.bestCurrentStreak === 1 ? 'period' : 'periods'}
            </span>
          </div>
        </article>

        <article className="stat-card">
          <span className="stat-label">Total Check-ins</span>
          <div className="stat-value-row">
            <span className="stat-value" data-testid="stat-checkins">
              {stats.totalCheckIns}
            </span>
            <span className="stat-sub">all time</span>
          </div>
        </article>
      </div>
    </section>
  );
}
