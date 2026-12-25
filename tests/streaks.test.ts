import { describe, expect, it } from 'vitest';
import {
  calculateCompletionRate,
  calculateCurrentStreak,
  calculateLongestStreak,
  computeSummaryStats,
  filterAndSortLoops,
  isCompletedForCurrentPeriod,
  toggleCheckInForDate,
} from '../src/shared/streaks.js';
import type { Loop } from '../src/shared/types.js';

function makeLoop(overrides: Partial<Loop> = {}): Loop {
  return {
    id: 'loop-1',
    title: 'Sample Loop',
    description: 'Test description',
    category: 'engineering',
    cadence: 'daily',
    priority: 'medium',
    checkIns: [],
    archived: false,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

describe('streak & completion calculations', () => {
  it('calculates daily current and longest streaks accurately', () => {
    const loop = makeLoop({
      cadence: 'daily',
      checkIns: [
        '2026-12-01',
        '2026-12-02',
        '2026-12-03',
        '2026-12-04',
        '2026-12-10',
        '2026-12-11',
        '2026-12-12',
      ],
    });

    expect(calculateCurrentStreak(loop, '2026-12-12')).toBe(3);
    // Still preserves streak on the next day before check-in
    expect(calculateCurrentStreak(loop, '2026-12-13')).toBe(3);
    // Breaks if a full day is missed
    expect(calculateCurrentStreak(loop, '2026-12-14')).toBe(0);
    expect(calculateLongestStreak(loop)).toBe(4);
  });

  it('skips weekends for weekdays cadence streaks', () => {
    // 2026-12-11 is Friday, 2026-12-14 is Monday
    const loop = makeLoop({
      cadence: 'weekdays',
      checkIns: ['2026-12-10', '2026-12-11', '2026-12-14'],
    });

    expect(calculateCurrentStreak(loop, '2026-12-14')).toBe(3);
    expect(calculateLongestStreak(loop)).toBe(3);
  });

  it('calculates weekly streaks across ISO weeks', () => {
    const loop = makeLoop({
      cadence: 'weekly',
      checkIns: ['2026-11-25', '2026-12-02', '2026-12-09', '2026-12-17'],
    });

    expect(isCompletedForCurrentPeriod(loop, '2026-12-18')).toBe(true);
    expect(calculateCurrentStreak(loop, '2026-12-18')).toBe(4);
    expect(calculateLongestStreak(loop)).toBe(4);
    expect(calculateCompletionRate(loop, '2026-12-18')).toBe(100);
  });

  it('toggles weekly check-ins cleanly for the entire ISO week', () => {
    const loop = makeLoop({
      cadence: 'weekly',
      checkIns: ['2026-12-09', '2026-12-15'], // Tue of week 2026-12-14
    });

    // Toggling on Thursday of the same week unmarks the week
    const unchecked = toggleCheckInForDate(loop, '2026-12-17');
    expect(unchecked.completed).toBe(false);
    expect(unchecked.checkIns).toEqual(['2026-12-09']);

    // Toggling again marks the week complete
    const rechecked = toggleCheckInForDate(
      { cadence: 'weekly', checkIns: unchecked.checkIns },
      '2026-12-17',
    );
    expect(rechecked.completed).toBe(true);
    expect(rechecked.checkIns).toEqual(['2026-12-09', '2026-12-17']);
  });

  it('computes summary statistics and filters/sorts loops', () => {
    const loops: Loop[] = [
      makeLoop({
        id: 'a',
        title: 'Alpha Focus',
        category: 'focus',
        priority: 'low',
        checkIns: ['2026-12-11', '2026-12-12'],
      }),
      makeLoop({
        id: 'b',
        title: 'Beta Security',
        category: 'operations',
        priority: 'high',
        checkIns: ['2026-12-10', '2026-12-11'],
      }),
      makeLoop({
        id: 'c',
        title: 'Archived Habit',
        archived: true,
        checkIns: ['2026-12-01'],
      }),
    ];

    const stats = computeSummaryStats(loops, '2026-12-12');
    expect(stats).toEqual({
      totalActive: 2,
      completedCurrentPeriod: 1,
      completionPercentage: 50,
      bestCurrentStreak: 2,
      totalCheckIns: 5,
      archivedCount: 1,
    });

    const pending = filterAndSortLoops(
      loops,
      { status: 'pending' },
      '2026-12-12',
    );
    expect(pending.map((l) => l.id)).toEqual(['b']);

    const byTitle = filterAndSortLoops(
      loops,
      { status: 'active', sort: 'title' },
      '2026-12-12',
    );
    expect(byTitle.map((l) => l.id)).toEqual(['a', 'b']);

    const searched = filterAndSortLoops(
      loops,
      { status: 'all', search: 'archived' },
      '2026-12-12',
    );
    expect(searched.map((l) => l.id)).toEqual(['c']);
  });
});
