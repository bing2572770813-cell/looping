export type RegexFlag = 'g' | 'i' | 'm' | 's';

export interface RegexPreset {
  id: string;
  label: string;
  pattern: string;
  flags: RegexFlag[];
  sampleText: string;
}

export interface RegexMatchItem {
  index: number;
  endIndex: number;
  match: string;
  groups: string[];
  namedGroups: Record<string, string | undefined>;
}

export interface HighlightSegment {
  text: string;
  isMatch: boolean;
  matchOrder?: number;
}

export interface RegexExecutionResult {
  ok: boolean;
  error?: string;
  warning?: string;
  matches: RegexMatchItem[];
  segments: HighlightSegment[];
  truncated: boolean;
  durationMs: number;
}

export const MAX_PATTERN_LENGTH = 500;
export const MAX_INPUT_LENGTH = 100_000;
export const MAX_MATCHES = 2_000;
export const MAX_EXEC_MS = 100;

export const REGEX_PRESETS: readonly RegexPreset[] = [
  {
    id: 'email',
    label: 'Email Address',
    pattern: '([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})',
    flags: ['g'],
    sampleText: 'Contact dev-team@looping.dev or support+alerts@example.org for status updates.',
  },
  {
    id: 'url',
    label: 'HTTPS URL',
    pattern: 'https?://([a-zA-Z0-9.-]+)(/[\\w./?%&=-]*)?',
    flags: ['g'],
    sampleText: 'Docs at https://looping.dev/docs/architecture and http://localhost:5173/tools.',
  },
  {
    id: 'iso-date',
    label: 'ISO 8601 Date',
    pattern: '(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})',
    flags: ['g'],
    sampleText: 'Release milestones: 2026-03-15, 2026-06-30, and 2026-12-24.',
  },
  {
    id: 'ipv4',
    label: 'IPv4 Address',
    pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.){3}(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\b',
    flags: ['g'],
    sampleText: 'Allowed hosts: 127.0.0.1, 10.0.0.42, 192.168.1.254 (invalid: 999.1.1.1).',
  },
  {
    id: 'semver',
    label: 'SemVer Tag',
    pattern: 'v?(?<major>\\d+)\\.(?<minor>\\d+)\\.(?<patch>\\d+)(?:-(?<pre>[0-9A-Za-z.-]+))?',
    flags: ['g'],
    sampleText: 'Upgraded packages from v1.4.2 to 2.0.0-rc.1 and 2.1.0.',
  },
];

/**
 * Static ReDoS risk detector that rejects common catastrophic backtracking
 * constructs before executing RegExp on user input:
 *  - Nested quantifiers like (a+)+, (a*)*, (\w+){2,}, (.+)+
 *  - Quantified overlapping alternations like (a|a)+, (a|aa)+, (\w|\d)+
 *  - Repeated ambiguous wildcards like .*.*.*
 */
export function detectReDoSRisk(pattern: string): string | null {
  if (pattern.length > MAX_PATTERN_LENGTH) {
    return `Pattern exceeds maximum safe length of ${MAX_PATTERN_LENGTH} characters.`;
  }

  // Strip escaped characters and character classes to inspect group/quantifier structure
  let sanitized = '';
  let inCharClass = false;
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === '\\') {
      sanitized += 'x';
      i += 1;
      continue;
    }
    if (ch === '[' && !inCharClass) {
      inCharClass = true;
      sanitized += 'x';
      continue;
    }
    if (ch === ']' && inCharClass) {
      inCharClass = false;
      continue;
    }
    if (!inCharClass) {
      sanitized += ch;
    }
  }

  // 1. Detect nested quantifiers inside quantified groups: e.g., (a+)+, (a*)+, (a{2,})+
  const stack: Array<{ hasQuantifier: boolean; start: number }> = [];
  const isQuantifier = (c: string | undefined): boolean =>
    c === '+' || c === '*' || c === '{';

  for (let i = 0; i < sanitized.length; i += 1) {
    const ch = sanitized[i];
    if (ch === '(') {
      stack.push({ hasQuantifier: false, start: i });
    } else if (ch === ')') {
      const group = stack.pop();
      const next = sanitized[i + 1];
      if (group) {
        const groupIsQuantified = isQuantifier(next);
        if (groupIsQuantified && group.hasQuantifier) {
          return 'Potentially unsafe nested quantifier detected (ReDoS protection). Simplify the pattern to avoid catastrophic backtracking.';
        }
        // Check quantified alternation inside group, e.g., (a|aa)+ or (a|a)+
        const inner = sanitized.slice(group.start + 1, i);
        if (groupIsQuantified && inner.includes('|')) {
          const branches = inner
            .replace(/^\?:/, '')
            .split('|')
            .map((b) => b.trim());
          const unique = new Set(branches);
          if (unique.size < branches.length) {
            return 'Potentially unsafe duplicate alternation inside a quantified group detected (ReDoS protection).';
          }
          for (let a = 0; a < branches.length; a += 1) {
            for (let b = a + 1; b < branches.length; b += 1) {
              const left = branches[a];
              const right = branches[b];
              if (left && right && (left.startsWith(right) || right.startsWith(left))) {
                return 'Potentially unsafe overlapping alternation inside a quantified group detected (ReDoS protection).';
              }
            }
          }
        }
        if (stack.length > 0 && (group.hasQuantifier || groupIsQuantified)) {
          stack[stack.length - 1].hasQuantifier = true;
        }
      }
    } else if (isQuantifier(ch) && stack.length > 0) {
      // Ignore lazy modifier '?' or non-capturing '(?:'
      stack[stack.length - 1].hasQuantifier = true;
    }
  }

  // 2. Detect excessive chained unbounded wildcards (e.g., .*.*.*.*)
  const wildcardChains = sanitized.match(/(\.\*|\.\+)/g);
  if (wildcardChains && wildcardChains.length >= 4) {
    return 'Pattern contains too many chained unbounded wildcards (ReDoS protection).';
  }

  return null;
}

export function buildHighlightSegments(text: string, matches: readonly RegexMatchItem[]): HighlightSegment[] {
  if (!text) {
    return [];
  }
  if (matches.length === 0) {
    return [{ text, isMatch: false }];
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  matches.forEach((m, idx) => {
    if (m.index > cursor) {
      segments.push({ text: text.slice(cursor, m.index), isMatch: false });
    }
    if (m.endIndex > m.index) {
      segments.push({
        text: text.slice(m.index, m.endIndex),
        isMatch: true,
        matchOrder: idx + 1,
      });
      cursor = m.endIndex;
    }
  });

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), isMatch: false });
  }

  return segments;
}

export function runSafeRegex(
  pattern: string,
  flags: readonly RegexFlag[],
  input: string,
): RegexExecutionResult {
  const startTime = performance.now();

  if (!pattern) {
    return {
      ok: true,
      matches: [],
      segments: input ? [{ text: input, isMatch: false }] : [],
      truncated: false,
      durationMs: 0,
    };
  }

  if (input.length > MAX_INPUT_LENGTH) {
    return {
      ok: false,
      error: `Input exceeds maximum safe length of ${MAX_INPUT_LENGTH.toLocaleString()} characters.`,
      matches: [],
      segments: [],
      truncated: false,
      durationMs: performance.now() - startTime,
    };
  }

  const redosRisk = detectReDoSRisk(pattern);
  if (redosRisk) {
    return {
      ok: false,
      error: redosRisk,
      matches: [],
      segments: input ? [{ text: input, isMatch: false }] : [],
      truncated: false,
      durationMs: performance.now() - startTime,
    };
  }

  const allowedFlags = Array.from(new Set(flags)).filter((f): f is RegexFlag =>
    ['g', 'i', 'm', 's'].includes(f),
  );
  const flagString = allowedFlags.join('');

  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flagString);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid regular expression.',
      matches: [],
      segments: input ? [{ text: input, isMatch: false }] : [],
      truncated: false,
      durationMs: performance.now() - startTime,
    };
  }

  const matches: RegexMatchItem[] = [];
  let truncated = false;
  let warning: string | undefined;

  if (!allowedFlags.includes('g')) {
    const execResult = regex.exec(input);
    if (execResult) {
      matches.push({
        index: execResult.index,
        endIndex: execResult.index + execResult[0].length,
        match: execResult[0],
        groups: execResult.slice(1).map((g) => (g === undefined ? '' : g)),
        namedGroups: execResult.groups ? { ...execResult.groups } : {},
      });
    }
  } else {
    let result: RegExpExecArray | null;
    while ((result = regex.exec(input)) !== null) {
      matches.push({
        index: result.index,
        endIndex: result.index + result[0].length,
        match: result[0],
        groups: result.slice(1).map((g) => (g === undefined ? '' : g)),
        namedGroups: result.groups ? { ...result.groups } : {},
      });

      // Guard against zero-length infinite loops
      if (result[0].length === 0) {
        regex.lastIndex += 1;
      }

      if (matches.length >= MAX_MATCHES) {
        truncated = true;
        warning = `Stopped after ${MAX_MATCHES.toLocaleString()} matches to keep the UI responsive.`;
        break;
      }

      if (performance.now() - startTime > MAX_EXEC_MS) {
        truncated = true;
        warning = `Execution stopped after ${MAX_EXEC_MS}ms time budget (ReDoS protection).`;
        break;
      }
    }
  }

  return {
    ok: true,
    warning,
    matches,
    segments: buildHighlightSegments(input, matches),
    truncated,
    durationMs: Number((performance.now() - startTime).toFixed(2)),
  };
}
