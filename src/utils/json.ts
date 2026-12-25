import { computeLineDiff, type DiffLine } from './text';

export interface JsonValidationResult {
  valid: boolean;
  value?: unknown;
  error?: {
    message: string;
    line: number;
    column: number;
    position?: number;
  };
}

export interface JsonDiffResult {
  ok: boolean;
  error?: string;
  lines: DiffLine[];
  addedCount: number;
  removedCount: number;
  unchangedCount: number;
  truncated: boolean;
}

function positionToLineColumn(input: string, position: number): { line: number; column: number } {
  const safePos = Math.max(0, Math.min(position, input.length));
  let line = 1;
  let column = 1;

  for (let i = 0; i < safePos; i += 1) {
    if (input[i] === '\n') {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
  }
  return { line, column };
}

function extractErrorLocation(input: string, message: string): { line: number; column: number; position?: number } {
  // Firefox / Safari / newer engines: "at line X column Y"
  const lineColMatch = message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (lineColMatch) {
    return {
      line: Number(lineColMatch[1]),
      column: Number(lineColMatch[2]),
    };
  }

  // V8 / Node / Chromium: "at position N"
  const posMatch = message.match(/position\s+(\d+)/i);
  if (posMatch) {
    const position = Number(posMatch[1]);
    return { ...positionToLineColumn(input, position), position };
  }

  // Unexpected end of JSON input -> end of text
  if (/end of json/i.test(message)) {
    return positionToLineColumn(input, input.length);
  }

  // Fallback heuristic: find first line with likely syntax break
  return positionToLineColumn(input, input.length);
}

export function validateJson(input: string): JsonValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: {
        message: 'Input is empty. Enter valid JSON to validate or format.',
        line: 1,
        column: 1,
      },
    };
  }

  try {
    const value: unknown = JSON.parse(input);
    return { valid: true, value };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON syntax';
    const loc = extractErrorLocation(input, message);
    return {
      valid: false,
      error: {
        message,
        line: loc.line,
        column: loc.column,
        position: loc.position,
      },
    };
  }
}

export function sortJsonKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeys);
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = sortJsonKeys(record[key]);
    }
    return sorted;
  }
  return value;
}

export function formatJson(
  input: string,
  indent: 2 | 4 = 2,
  sortKeys = false,
): { ok: true; output: string } | { ok: false; error: NonNullable<JsonValidationResult['error']> } {
  const validation = validateJson(input);
  if (!validation.valid) {
    return { ok: false, error: validation.error! };
  }
  const target = sortKeys ? sortJsonKeys(validation.value) : validation.value;
  return { ok: true, output: JSON.stringify(target, null, indent) };
}

export function minifyJson(
  input: string,
): { ok: true; output: string } | { ok: false; error: NonNullable<JsonValidationResult['error']> } {
  const validation = validateJson(input);
  if (!validation.valid) {
    return { ok: false, error: validation.error! };
  }
  return { ok: true, output: JSON.stringify(validation.value) };
}

export function diffJson(leftRaw: string, rightRaw: string, sortKeys = true): JsonDiffResult {
  const leftCheck = validateJson(leftRaw);
  if (!leftCheck.valid) {
    const e = leftCheck.error!;
    return {
      ok: false,
      error: `Left JSON invalid at line ${e.line}, column ${e.column}: ${e.message}`,
      lines: [],
      addedCount: 0,
      removedCount: 0,
      unchangedCount: 0,
      truncated: false,
    };
  }

  const rightCheck = validateJson(rightRaw);
  if (!rightCheck.valid) {
    const e = rightCheck.error!;
    return {
      ok: false,
      error: `Right JSON invalid at line ${e.line}, column ${e.column}: ${e.message}`,
      lines: [],
      addedCount: 0,
      removedCount: 0,
      unchangedCount: 0,
      truncated: false,
    };
  }

  const leftFormatted = JSON.stringify(
    sortKeys ? sortJsonKeys(leftCheck.value) : leftCheck.value,
    null,
    2,
  );
  const rightFormatted = JSON.stringify(
    sortKeys ? sortJsonKeys(rightCheck.value) : rightCheck.value,
    null,
    2,
  );

  const diff = computeLineDiff(leftFormatted, rightFormatted);
  return {
    ok: true,
    ...diff,
  };
}

export const SAMPLE_JSON_LEFT = `{
  "service": "looping-toolbox",
  "version": "1.0.0",
  "privacy": {
    "clientSideOnly": true,
    "telemetry": false
  },
  "features": ["json", "regex", "jwt", "uuid"]
}`;

export const SAMPLE_JSON_RIGHT = `{
  "service": "looping-toolbox",
  "version": "1.1.0",
  "privacy": {
    "clientSideOnly": true,
    "telemetry": false,
    "cspEnabled": true
  },
  "features": ["json", "regex", "jwt", "uuid", "diff"]
}`;
