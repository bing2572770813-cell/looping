import { describe, expect, it } from 'vitest';
import {
  diffJson,
  formatJson,
  minifyJson,
  SAMPLE_JSON_LEFT,
  SAMPLE_JSON_RIGHT,
  validateJson,
} from '../src/utils/json';

describe('JSON utilities (FR-01)', () => {
  it('formats valid JSON with 2 or 4 spaces and optional key sorting', () => {
    const input = '{"b":1,"a":{"d":2,"c":3}}';

    const twoSpaces = formatJson(input, 2, false);
    expect(twoSpaces.ok).toBe(true);
    if (twoSpaces.ok) {
      expect(twoSpaces.output).toBe('{\n  "b": 1,\n  "a": {\n    "d": 2,\n    "c": 3\n  }\n}');
    }

    const fourSorted = formatJson(input, 4, true);
    expect(fourSorted.ok).toBe(true);
    if (fourSorted.ok) {
      expect(fourSorted.output).toBe(
        '{\n    "a": {\n        "c": 3,\n        "d": 2\n    },\n    "b": 1\n}',
      );
    }
  });

  it('minifies valid JSON cleanly', () => {
    const res = minifyJson(SAMPLE_JSON_LEFT);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.output).not.toContain('\n');
      expect(JSON.parse(res.output)).toEqual(JSON.parse(SAMPLE_JSON_LEFT));
    }
  });

  it('reports line and column details for invalid JSON', () => {
    const broken = '{\n  "ok": true,\n  "bad": \n}';
    const result = validateJson(broken);
    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
    expect(result.error!.line).toBeGreaterThanOrEqual(3);
    expect(result.error!.column).toBeGreaterThanOrEqual(1);
  });

  it('computes structured diff between two JSON documents', () => {
    const diff = diffJson(SAMPLE_JSON_LEFT, SAMPLE_JSON_RIGHT, true);
    expect(diff.ok).toBe(true);
    expect(diff.addedCount).toBeGreaterThan(0);
    expect(diff.removedCount).toBeGreaterThan(0);
    expect(diff.unchangedCount).toBeGreaterThan(0);
  });

  it('returns an error when diffing invalid JSON', () => {
    const diff = diffJson('{bad}', '{}');
    expect(diff.ok).toBe(false);
    expect(diff.error).toContain('Left JSON invalid');
  });
});
