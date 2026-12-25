export interface CaseConversions {
  camelCase: string;
  snake_case: string;
  PascalCase: string;
  'kebab-case': string;
  CONSTANT_CASE: string;
  'Title Case': string;
}

export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  bytes: number;
  lines: number;
}

export interface DiffLine {
  type: 'unchanged' | 'added' | 'removed';
  content: string;
  leftLineNumber: number | null;
  rightLineNumber: number | null;
}

export interface LineDiffResult {
  lines: DiffLine[];
  addedCount: number;
  removedCount: number;
  unchangedCount: number;
  truncated: boolean;
}

const MAX_LCS_CELLS = 250_000;

export function tokenizeIdentifier(input: string): string[] {
  const trimmed = input.trim();
  if (!trimmed) {
    return [];
  }

  // Insert spaces around camelCase / PascalCase / acronym boundaries
  const separated = trimmed
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-./\\:\s]+/g, ' ')
    .trim();

  if (!separated) {
    return [];
  }

  return separated
    .split(/\s+/)
    .map((word) => word.replace(/[^a-zA-Z0-9]/g, ''))
    .filter(Boolean);
}

function capitalize(word: string): string {
  if (!word) return '';
  return word[0].toUpperCase() + word.slice(1).toLowerCase();
}

export function convertCases(input: string): CaseConversions {
  const words = tokenizeIdentifier(input);
  if (words.length === 0) {
    return {
      camelCase: '',
      snake_case: '',
      PascalCase: '',
      'kebab-case': '',
      CONSTANT_CASE: '',
      'Title Case': '',
    };
  }

  const lower = words.map((w) => w.toLowerCase());
  const pascal = lower.map(capitalize).join('');

  return {
    camelCase: lower[0] + lower.slice(1).map(capitalize).join(''),
    snake_case: lower.join('_'),
    PascalCase: pascal,
    'kebab-case': lower.join('-'),
    CONSTANT_CASE: lower.map((w) => w.toUpperCase()).join('_'),
    'Title Case': lower.map(capitalize).join(' '),
  };
}

export function computeTextStats(input: string): TextStats {
  const bytes = new TextEncoder().encode(input).length;
  const characters = Array.from(input).length;
  const charactersNoSpaces = Array.from(input.replace(/\s/g, '')).length;
  const trimmed = input.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const lines = input.length === 0 ? 0 : input.split(/\r?\n/).length;

  return {
    words,
    characters,
    charactersNoSpaces,
    bytes,
    lines,
  };
}

export function computeLineDiff(leftText: string, rightText: string): LineDiffResult {
  const leftLines = leftText.length === 0 ? [] : leftText.split(/\r?\n/);
  const rightLines = rightText.length === 0 ? [] : rightText.split(/\r?\n/);

  const m = leftLines.length;
  const n = rightLines.length;

  // Fallback for extremely large texts to prevent quadratic memory spikes
  if (m * n > MAX_LCS_CELLS) {
    const lines: DiffLine[] = [];
    const maxLen = Math.max(m, n);
    let addedCount = 0;
    let removedCount = 0;
    let unchangedCount = 0;

    for (let i = 0; i < maxLen; i += 1) {
      const l = leftLines[i];
      const r = rightLines[i];
      if (l === r && l !== undefined) {
        lines.push({
          type: 'unchanged',
          content: l,
          leftLineNumber: i + 1,
          rightLineNumber: i + 1,
        });
        unchangedCount += 1;
      } else {
        if (l !== undefined) {
          lines.push({
            type: 'removed',
            content: l,
            leftLineNumber: i + 1,
            rightLineNumber: null,
          });
          removedCount += 1;
        }
        if (r !== undefined) {
          lines.push({
            type: 'added',
            content: r,
            leftLineNumber: null,
            rightLineNumber: i + 1,
          });
          addedCount += 1;
        }
      }
    }

    return { lines, addedCount, removedCount, unchangedCount, truncated: true };
  }

  // Standard LCS dynamic programming table
  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (leftLines[i] === rightLines[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let addedCount = 0;
  let removedCount = 0;
  let unchangedCount = 0;

  while (i < m && j < n) {
    if (leftLines[i] === rightLines[j]) {
      lines.push({
        type: 'unchanged',
        content: leftLines[i],
        leftLineNumber: i + 1,
        rightLineNumber: j + 1,
      });
      unchangedCount += 1;
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({
        type: 'removed',
        content: leftLines[i],
        leftLineNumber: i + 1,
        rightLineNumber: null,
      });
      removedCount += 1;
      i += 1;
    } else {
      lines.push({
        type: 'added',
        content: rightLines[j],
        leftLineNumber: null,
        rightLineNumber: j + 1,
      });
      addedCount += 1;
      j += 1;
    }
  }

  while (i < m) {
    lines.push({
      type: 'removed',
      content: leftLines[i],
      leftLineNumber: i + 1,
      rightLineNumber: null,
    });
    removedCount += 1;
    i += 1;
  }

  while (j < n) {
    lines.push({
      type: 'added',
      content: rightLines[j],
      leftLineNumber: null,
      rightLineNumber: j + 1,
    });
    addedCount += 1;
    j += 1;
  }

  return {
    lines,
    addedCount,
    removedCount,
    unchangedCount,
    truncated: false,
  };
}

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  // Set version 4 and variant 10xx per RFC 4122
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-');
}

export function generateUuidBatch(count: number, uppercase = false): string[] {
  const safeCount = Math.max(1, Math.min(20, Math.floor(count)));
  return Array.from({ length: safeCount }, () => {
    const id = generateUuidV4();
    return uppercase ? id.toUpperCase() : id;
  });
}
