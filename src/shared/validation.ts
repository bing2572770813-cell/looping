import {
  LOOP_CADENCES,
  LOOP_CATEGORIES,
  LOOP_FILTER_STATUSES,
  LOOP_PRIORITIES,
  LOOP_SORT_OPTIONS,
  type CreateLoopInput,
  type LoopCadence,
  type LoopCategory,
  type LoopFilterParams,
  type LoopFilterStatus,
  type LoopPriority,
  type LoopSortBy,
  type UpdateLoopInput,
} from './types.js';

export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 500;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
// Strip non-printable ASCII control characters (keeping tabs/newlines for descriptions)
const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export function sanitizeText(value: string, collapseNewlines = false): string {
  const cleaned = value.replace(CONTROL_CHARS_REGEX, '').trim();
  return collapseNewlines ? cleaned.replace(/\s+/g, ' ') : cleaned;
}

export function isValidId(id: unknown): id is string {
  return typeof id === 'string' && SAFE_ID_REGEX.test(id);
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function isOneOf<T extends string>(
  list: readonly T[],
  value: unknown,
): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

export function validateCreateLoopInput(
  raw: unknown,
): ValidationResult<CreateLoopInput> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const body = raw as Record<string, unknown>;

  if (typeof body.title !== 'string') {
    return { ok: false, error: 'Title is required and must be a string.' };
  }
  const title = sanitizeText(body.title, true);
  if (title.length === 0) {
    return { ok: false, error: 'Title cannot be empty.' };
  }
  if (title.length > TITLE_MAX_LENGTH) {
    return {
      ok: false,
      error: `Title must be at most ${TITLE_MAX_LENGTH} characters.`,
    };
  }

  let description = '';
  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      return { ok: false, error: 'Description must be a string.' };
    }
    description = sanitizeText(body.description, false);
    if (description.length > DESCRIPTION_MAX_LENGTH) {
      return {
        ok: false,
        error: `Description must be at most ${DESCRIPTION_MAX_LENGTH} characters.`,
      };
    }
  }

  const category: LoopCategory =
    body.category === undefined
      ? 'engineering'
      : isOneOf(LOOP_CATEGORIES, body.category)
        ? body.category
        : (null as never);

  if (!category) {
    return {
      ok: false,
      error: `Category must be one of: ${LOOP_CATEGORIES.join(', ')}.`,
    };
  }

  const cadence: LoopCadence =
    body.cadence === undefined
      ? 'daily'
      : isOneOf(LOOP_CADENCES, body.cadence)
        ? body.cadence
        : (null as never);

  if (!cadence) {
    return {
      ok: false,
      error: `Cadence must be one of: ${LOOP_CADENCES.join(', ')}.`,
    };
  }

  const priority: LoopPriority =
    body.priority === undefined
      ? 'medium'
      : isOneOf(LOOP_PRIORITIES, body.priority)
        ? body.priority
        : (null as never);

  if (!priority) {
    return {
      ok: false,
      error: `Priority must be one of: ${LOOP_PRIORITIES.join(', ')}.`,
    };
  }

  return {
    ok: true,
    value: {
      title,
      description,
      category,
      cadence,
      priority,
    },
  };
}

export function validateUpdateLoopInput(
  raw: unknown,
): ValidationResult<UpdateLoopInput> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const body = raw as Record<string, unknown>;
  const update: UpdateLoopInput = {};

  if (body.title !== undefined) {
    if (typeof body.title !== 'string') {
      return { ok: false, error: 'Title must be a string.' };
    }
    const title = sanitizeText(body.title, true);
    if (title.length === 0) {
      return { ok: false, error: 'Title cannot be empty.' };
    }
    if (title.length > TITLE_MAX_LENGTH) {
      return {
        ok: false,
        error: `Title must be at most ${TITLE_MAX_LENGTH} characters.`,
      };
    }
    update.title = title;
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      return { ok: false, error: 'Description must be a string.' };
    }
    const description = sanitizeText(body.description, false);
    if (description.length > DESCRIPTION_MAX_LENGTH) {
      return {
        ok: false,
        error: `Description must be at most ${DESCRIPTION_MAX_LENGTH} characters.`,
      };
    }
    update.description = description;
  }

  if (body.category !== undefined) {
    if (!isOneOf(LOOP_CATEGORIES, body.category)) {
      return {
        ok: false,
        error: `Category must be one of: ${LOOP_CATEGORIES.join(', ')}.`,
      };
    }
    update.category = body.category;
  }

  if (body.cadence !== undefined) {
    if (!isOneOf(LOOP_CADENCES, body.cadence)) {
      return {
        ok: false,
        error: `Cadence must be one of: ${LOOP_CADENCES.join(', ')}.`,
      };
    }
    update.cadence = body.cadence;
  }

  if (body.priority !== undefined) {
    if (!isOneOf(LOOP_PRIORITIES, body.priority)) {
      return {
        ok: false,
        error: `Priority must be one of: ${LOOP_PRIORITIES.join(', ')}.`,
      };
    }
    update.priority = body.priority;
  }

  if (body.archived !== undefined) {
    if (typeof body.archived !== 'boolean') {
      return { ok: false, error: 'Archived must be a boolean.' };
    }
    update.archived = body.archived;
  }

  if (Object.keys(update).length === 0) {
    return { ok: false, error: 'At least one valid field must be provided.' };
  }

  return { ok: true, value: update };
}

export function parseFilterQuery(
  query: Record<string, unknown>,
): ValidationResult<LoopFilterParams> {
  const params: LoopFilterParams = {};

  if (query.search !== undefined) {
    if (typeof query.search !== 'string') {
      return { ok: false, error: 'Invalid search parameter.' };
    }
    params.search = sanitizeText(query.search, true).slice(0, 120);
  }

  if (query.category !== undefined && query.category !== 'all' && query.category !== '') {
    if (!isOneOf(LOOP_CATEGORIES, query.category)) {
      return { ok: false, error: 'Invalid category filter.' };
    }
    params.category = query.category;
  } else {
    params.category = 'all';
  }

  if (query.status !== undefined && query.status !== '') {
    if (!isOneOf(LOOP_FILTER_STATUSES, query.status)) {
      return { ok: false, error: 'Invalid status filter.' };
    }
    params.status = query.status as LoopFilterStatus;
  } else {
    params.status = 'active';
  }

  if (query.priority !== undefined && query.priority !== 'all' && query.priority !== '') {
    if (!isOneOf(LOOP_PRIORITIES, query.priority)) {
      return { ok: false, error: 'Invalid priority filter.' };
    }
    params.priority = query.priority;
  } else {
    params.priority = 'all';
  }

  if (query.sort !== undefined && query.sort !== '') {
    if (!isOneOf(LOOP_SORT_OPTIONS, query.sort)) {
      return { ok: false, error: 'Invalid sort option.' };
    }
    params.sort = query.sort as LoopSortBy;
  } else {
    params.sort = 'priority';
  }

  if (query.date !== undefined && query.date !== '') {
    if (!isValidIsoDate(query.date)) {
      return { ok: false, error: 'Invalid date format. Expected YYYY-MM-DD.' };
    }
    params.date = query.date;
  }

  return { ok: true, value: params };
}
