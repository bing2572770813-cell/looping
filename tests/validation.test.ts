import { describe, expect, it } from 'vitest';
import {
  isValidId,
  isValidIsoDate,
  parseFilterQuery,
  TITLE_MAX_LENGTH,
  validateCreateLoopInput,
  validateUpdateLoopInput,
} from '../src/shared/validation.js';

describe('validation and sanitization', () => {
  it('validates and sanitizes valid create input', () => {
    const res = validateCreateLoopInput({
      title: '  Morning\u0000   Standup   Prep  ',
      description: 'Review PRs\u0007 and notes',
      category: 'engineering',
      cadence: 'weekdays',
      priority: 'high',
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.title).toBe('Morning Standup Prep');
      expect(res.value.description).toBe('Review PRs and notes');
      expect(res.value.category).toBe('engineering');
    }
  });

  it('rejects empty or overly long titles and invalid enums', () => {
    expect(validateCreateLoopInput({ title: '   ' }).ok).toBe(false);
    expect(
      validateCreateLoopInput({ title: 'a'.repeat(TITLE_MAX_LENGTH + 1) }).ok,
    ).toBe(false);
    expect(
      validateCreateLoopInput({ title: 'Valid', category: 'invalid' }).ok,
    ).toBe(false);
    expect(
      validateCreateLoopInput({ title: 'Valid', cadence: 'hourly' }).ok,
    ).toBe(false);
    expect(
      validateCreateLoopInput({ title: 'Valid', priority: 'urgent' }).ok,
    ).toBe(false);
  });

  it('rejects empty patch payloads and invalid types', () => {
    expect(validateUpdateLoopInput({}).ok).toBe(false);
    expect(validateUpdateLoopInput({ archived: 'true' }).ok).toBe(false);
    expect(validateUpdateLoopInput({ archived: true }).ok).toBe(true);
  });

  it('validates ISO dates strictly including calendar boundaries', () => {
    expect(isValidIsoDate('2026-12-24')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false); // 2026 is not a leap year
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('../etc/passwd')).toBe(false);
  });

  it('rejects path traversal and unsafe loop IDs', () => {
    expect(isValidId('loop-deep-work')).toBe(true);
    expect(isValidId('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isValidId('../secrets')).toBe(false);
    expect(isValidId('id/with/slash')).toBe(false);
    expect(isValidId('')).toBe(false);
  });

  it('validates filter query parameters safely', () => {
    const ok = parseFilterQuery({
      search: 'focus',
      status: 'pending',
      category: 'focus',
      priority: 'high',
      sort: 'streak',
      date: '2026-12-24',
    });
    expect(ok.ok).toBe(true);

    expect(parseFilterQuery({ status: 'hacked' }).ok).toBe(false);
    expect(parseFilterQuery({ date: 'not-a-date' }).ok).toBe(false);
  });
});
