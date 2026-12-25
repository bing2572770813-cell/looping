import { describe, expect, it } from 'vitest';
import {
  convertTimestamp,
  decodeBase64Utf8,
  decodeJwt,
  decodeUrl,
  encodeBase64Utf8,
  encodeUrl,
  SAMPLE_JWT,
} from '../src/utils/encoding';

describe('Encoding, Timestamp & JWT utilities (FR-03)', () => {
  it('encodes and decodes UTF-8 Base64 including Unicode and emoji', () => {
    const original = 'Looping Toolbox 🚀 café naïve 日本語';
    const encoded = encodeBase64Utf8(original);
    expect(encoded.ok).toBe(true);

    const decoded = decodeBase64Utf8(encoded.output);
    expect(decoded.ok).toBe(true);
    expect(decoded.output).toBe(original);

    const urlSafe = encodeBase64Utf8('foo?bar/baz+qux==', true);
    expect(urlSafe.ok).toBe(true);
    expect(urlSafe.output).not.toMatch(/[+/=]/);
    expect(decodeBase64Utf8(urlSafe.output).output).toBe('foo?bar/baz+qux==');
  });

  it('handles malformed Base64 and URL inputs gracefully', () => {
    expect(decodeBase64Utf8('!!!not-base64!!!').ok).toBe(false);
    expect(decodeUrl('%E0%A4%A').ok).toBe(false);
  });

  it('encodes and decodes URL strings accurately', () => {
    const raw = 'hello world & privacy=100% + café';
    const enc = encodeUrl(raw);
    expect(enc.ok).toBe(true);
    expect(enc.output).toContain('%20');
    expect(decodeUrl(enc.output).output).toBe(raw);
  });

  it('converts Unix seconds, Unix milliseconds, and ISO 8601 dates', () => {
    const fromSec = convertTimestamp('1735113600', 'auto', 1735113600000);
    expect(fromSec.ok).toBe(true);
    expect(fromSec.isoUtc).toBe('2024-12-25T08:00:00.000Z');
    expect(fromSec.unixSeconds).toBe(1735113600);
    expect(fromSec.unixMilliseconds).toBe(1735113600000);

    const fromMs = convertTimestamp('1735113600000', 'auto', 1735113600000);
    expect(fromMs.ok).toBe(true);
    expect(fromMs.unixSeconds).toBe(1735113600);

    const fromIso = convertTimestamp('2026-12-24T18:30:00.000Z');
    expect(fromIso.ok).toBe(true);
    expect(fromIso.isoUtc).toBe('2026-12-24T18:30:00.000Z');

    expect(convertTimestamp('not-a-date').ok).toBe(false);
  });

  it('decodes JWT header, payload, and standard time claims locally', () => {
    const decoded = decodeJwt(`Bearer ${SAMPLE_JWT}`, 1750000000000);
    expect(decoded.ok).toBe(true);
    expect(decoded.header).toEqual({ alg: 'HS256', typ: 'JWT' });
    expect(decoded.payload?.sub).toBe('user_42');
    expect(decoded.payload?.name).toBe('Ada Lovelace');
    expect(decoded.claims?.issuedAt).toBe('2024-12-25T08:00:00.000Z');
    expect(decoded.claims?.isExpired).toBe(false);

    expect(decodeJwt('invalid.token').ok).toBe(false);
  });
});
