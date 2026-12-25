export interface CodecResult {
  ok: boolean;
  output: string;
  error?: string;
}

export interface TimestampConversion {
  ok: boolean;
  error?: string;
  unixSeconds?: number;
  unixMilliseconds?: number;
  isoUtc?: string;
  localFormatted?: string;
  relative?: string;
}

export interface DecodedJwt {
  ok: boolean;
  error?: string;
  header?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  signature?: string;
  headerJson?: string;
  payloadJson?: string;
  claims?: {
    issuedAt?: string;
    notBefore?: string;
    expiresAt?: string;
    isExpired?: boolean;
  };
}

export function encodeBase64Utf8(input: string, urlSafe = false): CodecResult {
  try {
    const bytes = new TextEncoder().encode(input);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    let encoded = btoa(binary);
    if (urlSafe) {
      encoded = encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return { ok: true, output: encoded };
  } catch (err) {
    return {
      ok: false,
      output: '',
      error: err instanceof Error ? err.message : 'Failed to encode Base64.',
    };
  }
}

export function decodeBase64Utf8(input: string): CodecResult {
  const cleaned = input.trim().replace(/\s+/g, '');
  if (!cleaned) {
    return { ok: true, output: '' };
  }

  try {
    // Support both standard Base64 and Base64URL
    let normalized = cleaned.replace(/-/g, '+').replace(/_/g, '/');
    const padRemainder = normalized.length % 4;
    if (padRemainder === 1) {
      return { ok: false, output: '', error: 'Invalid Base64 string length.' };
    }
    if (padRemainder > 0) {
      normalized += '='.repeat(4 - padRemainder);
    }

    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const decoded = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    return { ok: true, output: decoded };
  } catch {
    return {
      ok: false,
      output: '',
      error: 'Invalid Base64 input. Verify characters and padding.',
    };
  }
}

export function encodeUrl(input: string): CodecResult {
  try {
    return { ok: true, output: encodeURIComponent(input) };
  } catch (err) {
    return {
      ok: false,
      output: '',
      error: err instanceof Error ? err.message : 'Failed to URL-encode input.',
    };
  }
}

export function decodeUrl(input: string): CodecResult {
  try {
    return { ok: true, output: decodeURIComponent(input) };
  } catch {
    return {
      ok: false,
      output: '',
      error: 'Invalid percent-encoded URL sequence.',
    };
  }
}

function formatRelativeTime(targetMs: number, nowMs: number): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000);
  const absSec = Math.abs(diffSec);
  const suffix = diffSec >= 0 ? 'from now' : 'ago';

  if (absSec < 5) return 'just now';
  if (absSec < 60) return `${absSec} second${absSec === 1 ? '' : 's'} ${suffix}`;
  const mins = Math.round(absSec / 60);
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ${suffix}`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ${suffix}`;
  const days = Math.round(hours / 24);
  if (days < 365) return `${days} day${days === 1 ? '' : 's'} ${suffix}`;
  const years = Number((days / 365).toFixed(1));
  return `${years} year${years === 1 ? '' : 's'} ${suffix}`;
}

export function convertTimestamp(
  input: string,
  unit: 'auto' | 'seconds' | 'milliseconds' = 'auto',
  nowMs = Date.now(),
): TimestampConversion {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a Unix timestamp or ISO date string.' };
  }

  let date: Date;

  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (!Number.isFinite(num)) {
      return { ok: false, error: 'Numeric timestamp is out of range.' };
    }
    const useMs =
      unit === 'milliseconds' || (unit === 'auto' && Math.abs(num) >= 1e11);
    const ms = useMs ? num : num * 1000;
    date = new Date(ms);
  } else {
    date = new Date(trimmed);
  }

  if (Number.isNaN(date.getTime())) {
    return {
      ok: false,
      error: 'Could not parse timestamp. Use Unix seconds/ms or ISO 8601 (e.g., 2026-12-24T12:00:00Z).',
    };
  }

  const ms = date.getTime();
  return {
    ok: true,
    unixSeconds: Math.floor(ms / 1000),
    unixMilliseconds: ms,
    isoUtc: date.toISOString(),
    localFormatted: date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short',
    }),
    relative: formatRelativeTime(ms, nowMs),
  };
}

export function decodeJwt(token: string, nowMs = Date.now()): DecodedJwt {
  const cleaned = token.trim().replace(/^Bearer\s+/i, '');
  if (!cleaned) {
    return { ok: false, error: 'Paste a JWT (header.payload.signature) to decode locally.' };
  }

  const parts = cleaned.split('.');
  if (parts.length !== 3) {
    return {
      ok: false,
      error: `Expected 3 dot-separated JWT segments, found ${parts.length}.`,
    };
  }

  const [headerPart, payloadPart, signaturePart] = parts;
  const headerDecoded = decodeBase64Utf8(headerPart);
  if (!headerDecoded.ok) {
    return { ok: false, error: `Failed to decode JWT header: ${headerDecoded.error}` };
  }

  const payloadDecoded = decodeBase64Utf8(payloadPart);
  if (!payloadDecoded.ok) {
    return { ok: false, error: `Failed to decode JWT payload: ${payloadDecoded.error}` };
  }

  let headerObj: unknown;
  let payloadObj: unknown;
  try {
    headerObj = JSON.parse(headerDecoded.output);
    payloadObj = JSON.parse(payloadDecoded.output);
  } catch {
    return {
      ok: false,
      error: 'Decoded JWT header or payload is not valid JSON.',
    };
  }

  if (
    !headerObj ||
    typeof headerObj !== 'object' ||
    Array.isArray(headerObj) ||
    !payloadObj ||
    typeof payloadObj !== 'object' ||
    Array.isArray(payloadObj)
  ) {
    return {
      ok: false,
      error: 'JWT header and payload must be JSON objects.',
    };
  }

  const header = headerObj as Record<string, unknown>;
  const payload = payloadObj as Record<string, unknown>;

  const claims: DecodedJwt['claims'] = {};
  if (typeof payload.iat === 'number' && Number.isFinite(payload.iat)) {
    claims.issuedAt = new Date(payload.iat * 1000).toISOString();
  }
  if (typeof payload.nbf === 'number' && Number.isFinite(payload.nbf)) {
    claims.notBefore = new Date(payload.nbf * 1000).toISOString();
  }
  if (typeof payload.exp === 'number' && Number.isFinite(payload.exp)) {
    claims.expiresAt = new Date(payload.exp * 1000).toISOString();
    claims.isExpired = payload.exp * 1000 < nowMs;
  }

  return {
    ok: true,
    header,
    payload,
    signature: signaturePart,
    headerJson: JSON.stringify(header, null, 2),
    payloadJson: JSON.stringify(payload, null, 2),
    claims,
  };
}

// Non-sensitive sample JWT (header: {"alg":"HS256","typ":"JWT"}, payload: demo claims)
export const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
  'eyJzdWIiOiJ1c2VyXzQyIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsInJvbGUiOiJlbmdpbmVlciIsImlhdCI6MTczNTExMzYwMCwiZXhwIjoxODkzNDU2MDAwfQ.' +
  'sample_unverified_signature_placeholder';
