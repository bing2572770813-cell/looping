import { describe, expect, it } from 'vitest';
import {
  detectReDoSRisk,
  MAX_INPUT_LENGTH,
  REGEX_PRESETS,
  runSafeRegex,
} from '../src/utils/regex';

describe('Regex utilities & ReDoS protection (FR-02)', () => {
  it('matches patterns with flags and extracts numbered and named capture groups', () => {
    const result = runSafeRegex(
      '(?<year>\\d{4})-(?<month>\\d{2})-(\\d{2})',
      ['g'],
      'Dates: 2026-01-15 and 2026-12-24',
    );
    expect(result.ok).toBe(true);
    expect(result.matches).toHaveLength(2);
    expect(result.matches[0].match).toBe('2026-01-15');
    expect(result.matches[0].namedGroups).toEqual({ year: '2026', month: '01' });
    expect(result.matches[0].groups).toEqual(['2026', '01', '15']);
    expect(result.segments.filter((s) => s.isMatch)).toHaveLength(2);
  });

  it('respects case-insensitive and multiline flags', () => {
    const res = runSafeRegex('^hello', ['g', 'i', 'm'], 'Hello world\nHELLO again');
    expect(res.ok).toBe(true);
    expect(res.matches).toHaveLength(2);
  });

  it('blocks ReDoS nested quantifier and overlapping alternation patterns', () => {
    expect(detectReDoSRisk('(a+)+')).not.toBeNull();
    expect(detectReDoSRisk('(a*)*')).not.toBeNull();
    expect(detectReDoSRisk('(a|aa)+')).not.toBeNull();

    const blocked = runSafeRegex('(a+)+$', ['g'], 'aaaaaaaaaaaaaaaaaaaaaaaaaaaa!');
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toMatch(/ReDoS/i);
  });

  it('handles zero-length matches without infinite loops', () => {
    const res = runSafeRegex('^', ['g', 'm'], 'line1\nline2');
    expect(res.ok).toBe(true);
    expect(res.matches.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects oversized inputs safely and validates all presets', () => {
    const huge = 'a'.repeat(MAX_INPUT_LENGTH + 1);
    const res = runSafeRegex('a', ['g'], huge);
    expect(res.ok).toBe(false);

    for (const preset of REGEX_PRESETS) {
      const presetRes = runSafeRegex(preset.pattern, preset.flags, preset.sampleText);
      expect(presetRes.ok).toBe(true);
      expect(presetRes.matches.length).toBeGreaterThan(0);
    }
  });
});
