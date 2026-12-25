import type {
  Loop,
  LoopFilterParams,
  LoopPriority,
  LoopStats,
} from './types.js';

const PRIORITY_RANK: Record<LoopPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/**
 * Returns YYYY-MM-DD in local time for the provided Date (defaults to now).
 */
export function getLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a validated YYYY-MM-DD string into a UTC Date at 00:00:00Z.
 */
export function parseIsoDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * Formats a UTC Date into YYYY-MM-DD.
 */
export function formatUtcIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Adds (or subtracts) calendar days to a YYYY-MM-DD string.
 */
export function addDays(isoDate: string, deltaDays: number): string {
  const dt = parseIsoDate(isoDate);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return formatUtcIsoDate(dt);
}

/**
 * Returns day of week in UTC: 0 = Sunday ... 6 = Saturday.
 */
export function getDayOfWeek(isoDate: string): number {
  return parseIsoDate(isoDate).getUTCDay();
}

export function isWeekday(isoDate: string): boolean {
  const day = getDayOfWeek(isoDate);
  return day >= 1 && day <= 5;
}

/**
 * Returns the Monday YYYY-MM-DD of the ISO week containing `isoDate`.
 */
export function getIsoWeekStart(isoDate: string): string {
  const dt = parseIsoDate(isoDate);
  const day = dt.getUTCDay(); // 0 (Sun) .. 6 (Sat)
  const diffToMonday = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diffToMonday);
  return formatUtcIsoDate(dt);
}

/**
 * Returns an array of the last `count` ISO dates ending with `referenceDate` (oldest -> newest).
 */
export function getRecentDays(referenceDate: string, count = 7): string[] {
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    days.push(addDays(referenceDate, -i));
  }
  return days;
}

/**
 * Checks whether a loop is completed for the current period containing `referenceDate`.
 */
export function isCompletedForCurrentPeriod(
  loop: Pick<Loop, 'cadence' | 'checkIns'>,
  referenceDate: string,
): boolean {
  if (loop.checkIns.length === 0) return false;
  if (loop.cadence === 'weekly') {
    const currentWeek = getIsoWeekStart(referenceDate);
    return loop.checkIns.some((d) => getIsoWeekStart(d) === currentWeek);
  }
  return loop.checkIns.includes(referenceDate);
}

/**
 * Toggles check-in for a loop at `referenceDate` and returns the updated sorted unique checkIns array
 * along with the resulting completion state.
 */
export function toggleCheckInForDate(
  loop: Pick<Loop, 'cadence' | 'checkIns'>,
  referenceDate: string,
): { checkIns: string[]; completed: boolean } {
  const uniqueSorted = Array.from(new Set(loop.checkIns)).sort();

  if (loop.cadence === 'weekly') {
    const currentWeek = getIsoWeekStart(referenceDate);
    const alreadyDoneThisWeek = uniqueSorted.some(
      (d) => getIsoWeekStart(d) === currentWeek,
    );
    if (alreadyDoneThisWeek) {
      return {
        checkIns: uniqueSorted.filter((d) => getIsoWeekStart(d) !== currentWeek),
        completed: false,
      };
    }
    return {
      checkIns: [...uniqueSorted, referenceDate].sort(),
      completed: true,
    };
  }

  if (uniqueSorted.includes(referenceDate)) {
    return {
      checkIns: uniqueSorted.filter((d) => d !== referenceDate),
      completed: false,
    };
  }

  return {
    checkIns: [...uniqueSorted, referenceDate].sort(),
    completed: true,
  };
}

/**
 * Returns the previous expected period date for daily or weekdays cadence.
 */
function previousExpectedDay(isoDate: string, cadence: 'daily' | 'weekdays'): string {
  let prev = addDays(isoDate, -1);
  if (cadence === 'weekdays') {
    while (!isWeekday(prev)) {
      prev = addDays(prev, -1);
    }
  }
  return prev;
}

/**
 * Calculates the current active streak as of `referenceDate`.
 * If today/current period is not yet checked in, the streak still counts if the immediately
 * preceding period was completed (so streaks don't appear broken before today's check-in).
 */
export function calculateCurrentStreak(
  loop: Pick<Loop, 'cadence' | 'checkIns'>,
  referenceDate: string,
): number {
  if (loop.checkIns.length === 0) return 0;

  if (loop.cadence === 'weekly') {
    const weeks = new Set(loop.checkIns.map(getIsoWeekStart));
    let cursor = getIsoWeekStart(referenceDate);
    if (!weeks.has(cursor)) {
      cursor = addDays(cursor, -7);
      if (!weeks.has(cursor)) return 0;
    }
    let streak = 0;
    while (weeks.has(cursor)) {
      streak += 1;
      cursor = addDays(cursor, -7);
    }
    return streak;
  }

  const dates = new Set(loop.checkIns);
  let cursor = referenceDate;

  if (loop.cadence === 'weekdays' && !isWeekday(cursor)) {
    if (dates.has(cursor)) {
      // Allow weekend bonus check-in to start the streak, then step to Friday.
      let streak = 1;
      let weekdayCursor = previousExpectedDay(cursor, 'weekdays');
      while (dates.has(weekdayCursor)) {
        streak += 1;
        weekdayCursor = previousExpectedDay(weekdayCursor, 'weekdays');
      }
      return streak;
    }
    cursor = previousExpectedDay(cursor, 'weekdays');
  }

  if (!dates.has(cursor)) {
    cursor = previousExpectedDay(cursor, loop.cadence);
    if (!dates.has(cursor)) return 0;
  }

  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = previousExpectedDay(cursor, loop.cadence);
  }
  return streak;
}

/**
 * Calculates the longest historical streak across all check-ins.
 */
export function calculateLongestStreak(
  loop: Pick<Loop, 'cadence' | 'checkIns'>,
): number {
  if (loop.checkIns.length === 0) return 0;

  if (loop.cadence === 'weekly') {
    const uniqueWeeks = Array.from(
      new Set(loop.checkIns.map(getIsoWeekStart)),
    ).sort();
    let best = 0;
    let current = 0;
    for (let i = 0; i < uniqueWeeks.length; i += 1) {
      if (i === 0 || addDays(uniqueWeeks[i - 1], 7) === uniqueWeeks[i]) {
        current += 1;
      } else {
        current = 1;
      }
      if (current > best) best = current;
    }
    return best;
  }

  const uniqueDays = Array.from(new Set(loop.checkIns)).sort();
  let best = 0;
  let current = 0;

  for (let i = 0; i < uniqueDays.length; i += 1) {
    if (i === 0) {
      current = 1;
    } else {
      const prev = uniqueDays[i - 1];
      const curr = uniqueDays[i];
      const expectedPrev = previousExpectedDay(curr, loop.cadence);
      if (prev === expectedPrev || addDays(prev, 1) === curr) {
        current += 1;
      } else {
        current = 1;
      }
    }
    if (current > best) best = current;
  }

  return best;
}

/**
 * Calculates completion percentage (0..100) over a recent window:
 * - daily: last 14 days
 * - weekdays: last 10 weekdays
 * - weekly: last 4 ISO weeks
 */
export function calculateCompletionRate(
  loop: Pick<Loop, 'cadence' | 'checkIns'>,
  referenceDate: string,
): number {
  if (loop.checkIns.length === 0) return 0;

  if (loop.cadence === 'weekly') {
    const weeks = new Set(loop.checkIns.map(getIsoWeekStart));
    const currentWeek = getIsoWeekStart(referenceDate);
    let completed = 0;
    const totalWeeks = 4;
    for (let i = 0; i < totalWeeks; i += 1) {
      if (weeks.has(addDays(currentWeek, -i * 7))) {
        completed += 1;
      }
    }
    return Math.round((completed / totalWeeks) * 100);
  }

  const dates = new Set(loop.checkIns);

  if (loop.cadence === 'weekdays') {
    let checked = 0;
    let counted = 0;
    let cursor = referenceDate;
    while (counted < 10) {
      if (isWeekday(cursor)) {
        counted += 1;
        if (dates.has(cursor)) checked += 1;
      }
      cursor = addDays(cursor, -1);
    }
    return Math.round((checked / 10) * 100);
  }

  const windowDays = 14;
  let completed = 0;
  for (let i = 0; i < windowDays; i += 1) {
    if (dates.has(addDays(referenceDate, -i))) {
      completed += 1;
    }
  }
  return Math.round((completed / windowDays) * 100);
}

/**
 * Computes dashboard summary statistics across all loops.
 */
export function computeSummaryStats(
  loops: Loop[],
  referenceDate: string,
): LoopStats {
  const activeLoops = loops.filter((l) => !l.archived);
  const archivedCount = loops.length - activeLoops.length;
  const completedCurrentPeriod = activeLoops.filter((l) =>
    isCompletedForCurrentPeriod(l, referenceDate),
  ).length;

  const completionPercentage =
    activeLoops.length === 0
      ? 0
      : Math.round((completedCurrentPeriod / activeLoops.length) * 100);

  let bestCurrentStreak = 0;
  let totalCheckIns = 0;

  for (const loop of loops) {
    totalCheckIns += loop.checkIns.length;
    if (!loop.archived) {
      const streak = calculateCurrentStreak(loop, referenceDate);
      if (streak > bestCurrentStreak) bestCurrentStreak = streak;
    }
  }

  return {
    totalActive: activeLoops.length,
    completedCurrentPeriod,
    completionPercentage,
    bestCurrentStreak,
    totalCheckIns,
    archivedCount,
  };
}

/**
 * Filters and sorts loops according to user query parameters.
 */
export function filterAndSortLoops(
  loops: Loop[],
  params: LoopFilterParams,
  referenceDate: string,
): Loop[] {
  const search = params.search?.trim().toLowerCase() ?? '';
  const status = params.status ?? 'active';
  const category = params.category ?? 'all';
  const priority = params.priority ?? 'all';
  const sort = params.sort ?? 'priority';

  const filtered = loops.filter((loop) => {
    if (status === 'active' && loop.archived) return false;
    if (status === 'archived' && !loop.archived) return false;
    if (status === 'completed') {
      if (loop.archived || !isCompletedForCurrentPeriod(loop, referenceDate)) {
        return false;
      }
    }
    if (status === 'pending') {
      if (loop.archived || isCompletedForCurrentPeriod(loop, referenceDate)) {
        return false;
      }
    }

    if (category !== 'all' && loop.category !== category) return false;
    if (priority !== 'all' && loop.priority !== priority) return false;

    if (search.length > 0) {
      const haystack = `${loop.title} ${loop.description} ${loop.category}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sort) {
      case 'streak': {
        const diff =
          calculateCurrentStreak(b, referenceDate) -
          calculateCurrentStreak(a, referenceDate);
        if (diff !== 0) return diff;
        return a.title.localeCompare(b.title);
      }
      case 'title':
        return a.title.localeCompare(b.title);
      case 'updated':
        return b.updatedAt.localeCompare(a.updatedAt);
      case 'created':
        return b.createdAt.localeCompare(a.createdAt);
      case 'priority':
      default: {
        // Pending active items first, then priority rank, then title
        const aDone = isCompletedForCurrentPeriod(a, referenceDate) ? 1 : 0;
        const bDone = isCompletedForCurrentPeriod(b, referenceDate) ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (pDiff !== 0) return pDiff;
        return b.updatedAt.localeCompare(a.updatedAt);
      }
    }
  });
}
