export const LOOP_CATEGORIES = [
  'engineering',
  'focus',
  'health',
  'learning',
  'operations',
  'personal',
] as const;

export type LoopCategory = (typeof LOOP_CATEGORIES)[number];

export const LOOP_CADENCES = ['daily', 'weekdays', 'weekly'] as const;
export type LoopCadence = (typeof LOOP_CADENCES)[number];

export const LOOP_PRIORITIES = ['high', 'medium', 'low'] as const;
export type LoopPriority = (typeof LOOP_PRIORITIES)[number];

export const LOOP_FILTER_STATUSES = [
  'active',
  'completed',
  'pending',
  'archived',
  'all',
] as const;
export type LoopFilterStatus = (typeof LOOP_FILTER_STATUSES)[number];

export const LOOP_SORT_OPTIONS = [
  'priority',
  'streak',
  'updated',
  'title',
  'created',
] as const;
export type LoopSortBy = (typeof LOOP_SORT_OPTIONS)[number];

export interface Loop {
  id: string;
  title: string;
  description: string;
  category: LoopCategory;
  cadence: LoopCadence;
  priority: LoopPriority;
  checkIns: string[]; // Sorted unique ISO dates YYYY-MM-DD
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLoopInput {
  title: string;
  description?: string;
  category: LoopCategory;
  cadence: LoopCadence;
  priority: LoopPriority;
}

export interface UpdateLoopInput {
  title?: string;
  description?: string;
  category?: LoopCategory;
  cadence?: LoopCadence;
  priority?: LoopPriority;
  archived?: boolean;
}

export interface LoopFilterParams {
  search?: string;
  category?: LoopCategory | 'all';
  status?: LoopFilterStatus;
  priority?: LoopPriority | 'all';
  sort?: LoopSortBy;
  date?: string;
}

export interface LoopStats {
  totalActive: number;
  completedCurrentPeriod: number;
  completionPercentage: number;
  bestCurrentStreak: number;
  totalCheckIns: number;
  archivedCount: number;
}

export interface LoopsListResponse {
  loops: Loop[];
  stats: LoopStats;
  referenceDate: string;
}

export interface LoopResponse {
  loop: Loop;
}

export interface ToggleLoopResponse {
  loop: Loop;
  completed: boolean;
  referenceDate: string;
}

export const CATEGORY_LABELS: Record<LoopCategory, string> = {
  engineering: 'Engineering',
  focus: 'Focus',
  health: 'Health',
  learning: 'Learning',
  operations: 'Operations',
  personal: 'Personal',
};

export const CADENCE_LABELS: Record<LoopCadence, string> = {
  daily: 'Daily',
  weekdays: 'Weekdays',
  weekly: 'Weekly',
};

export const PRIORITY_LABELS: Record<LoopPriority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};
