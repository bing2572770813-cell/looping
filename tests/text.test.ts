import { describe, expect, it } from 'vitest';
import {
  computeLineDiff,
  computeTextStats,
  convertCases,
  generateUuidBatch,
  generateUuidV4,
} from '../src/utils/text';

describe('Text, Naming & UUID utilities (FR-04)', () => {
  it('converts mixed identifiers to camelCase, snake_case, PascalCase, kebab-case, CONSTANT_CASE, and Title Case', () => {
    const result = convertCases('get_userProfile-HTTPResponse');
    expect(result).toEqual({
      camelCase: 'getUserProfileHttpResponse',
      snake_case: 'get_user_profile_http_response',
      PascalCase: 'GetUserProfileHttpResponse',
      'kebab-case': 'get-user-profile-http-response',
      CONSTANT_CASE: 'GET_USER_PROFILE_HTTP_RESPONSE',
      'Title Case': 'Get User Profile Http Response',
    });
  });

  it('computes accurate word, character, line, and UTF-8 byte counts', () => {
    const stats = computeTextStats('Hello café 🚀\nSecond line');
    expect(stats.words).toBe(5);
    expect(stats.lines).toBe(2);
    expect(stats.characters).toBe(24);
    expect(stats.bytes).toBeGreaterThan(stats.characters); // multi-byte UTF-8
  });

  it('computes LCS line-by-line diff accurately', () => {
    const left = 'alpha\nbeta\ngamma';
    const right = 'alpha\ndelta\ngamma\nepsilon';
    const diff = computeLineDiff(left, right);

    expect(diff.unchangedCount).toBe(2);
    expect(diff.removedCount).toBe(1);
    expect(diff.addedCount).toBe(2);
    expect(diff.lines.some((l) => l.type === 'removed' && l.content === 'beta')).toBe(true);
    expect(diff.lines.some((l) => l.type === 'added' && l.content === 'delta')).toBe(true);
    expect(diff.lines.some((l) => l.type === 'added' && l.content === 'epsilon')).toBe(true);
  });

  it('generates valid RFC 4122 v4 UUIDs individually and in batches', () => {
    const uuidV4Regex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

    const single = generateUuidV4();
    expect(single).toMatch(uuidV4Regex);

    const batch = generateUuidBatch(5, true);
    expect(batch).toHaveLength(5);
    expect(new Set(batch).size).toBe(5);
    batch.forEach((id) => {
      expect(id).toBe(id.toUpperCase());
      expect(id.toLowerCase()).toMatch(uuidV4Regex);
    });
  });
});
