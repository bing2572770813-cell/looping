import { useMemo, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { ToolShell } from '../components/ToolShell';
import type { ToolProps } from '../types/tool';
import { decodeJwt, SAMPLE_JWT } from '../utils/encoding';

export default function JwtTool({ onAnnounce, isPinned, onTogglePin }: ToolProps) {
  const [token, setToken] = useState<string>(SAMPLE_JWT);

  const decoded = useMemo(() => decodeJwt(token), [token]);

  const handleLoadSample = () => {
    setToken(SAMPLE_JWT);
    onAnnounce('Loaded sample JWT.');
  };

  const handleClear = () => {
    setToken('');
    onAnnounce('Cleared JWT input.');
  };

  return (
    <ToolShell
      title="JWT Decoder"
      description="Inspect JWT header and payload claims 100% locally in your browser."
      isPinned={isPinned}
      onTogglePin={onTogglePin}
      onLoadSample={handleLoadSample}
      onClear={handleClear}
    >
      <div className="tool-panel-stack">
        <div className="warning-box" role="note" aria-label="Security notice">
          <strong>Security Notice — Signatures Are NOT Verified:</strong> Decoding runs
          100% locally in your browser and never sends tokens over the network. This tool
          only Base64URL-decodes the header and payload; it does <strong>not</strong>{' '}
          verify cryptographic signatures or trust claims.
        </div>

        <div className="field-card">
          <div className="field-header">
            <label htmlFor="jwt-input" className="field-label">
              Encoded JWT (Bearer prefix optional)
            </label>
            <span className="field-meta">{token.trim().length} chars</span>
          </div>
          <textarea
            id="jwt-input"
            className="code-textarea"
            rows={4}
            spellCheck={false}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
          />
        </div>

        {!decoded.ok ? (
          <div className="error-box" role="alert">
            <strong>Invalid JWT</strong>
            <p>{decoded.error}</p>
          </div>
        ) : (
          <>
            {decoded.claims &&
              (decoded.claims.issuedAt ||
                decoded.claims.expiresAt ||
                decoded.claims.notBefore) && (
                <div className="claims-bar" aria-label="Decoded standard time claims">
                  {decoded.claims.issuedAt && (
                    <span className="chip">
                      <strong>iat:</strong> {decoded.claims.issuedAt}
                    </span>
                  )}
                  {decoded.claims.notBefore && (
                    <span className="chip">
                      <strong>nbf:</strong> {decoded.claims.notBefore}
                    </span>
                  )}
                  {decoded.claims.expiresAt && (
                    <span
                      className={`chip ${decoded.claims.isExpired ? 'chip-danger' : 'chip-success'}`}
                    >
                      <strong>exp:</strong> {decoded.claims.expiresAt}{' '}
                      ({decoded.claims.isExpired ? 'Expired' : 'Active'})
                    </span>
                  )}
                </div>
              )}

            <div className="split-grid">
              <div className="field-card">
                <div className="field-header">
                  <label htmlFor="jwt-header" className="field-label">
                    Header (Decoded JSON)
                  </label>
                  <CopyButton
                    text={decoded.headerJson ?? ''}
                    label="JWT header"
                    onAnnounce={onAnnounce}
                  />
                </div>
                <textarea
                  id="jwt-header"
                  className="code-textarea"
                  rows={8}
                  readOnly
                  spellCheck={false}
                  value={decoded.headerJson ?? ''}
                />
              </div>

              <div className="field-card">
                <div className="field-header">
                  <label htmlFor="jwt-payload" className="field-label">
                    Payload (Decoded JSON)
                  </label>
                  <CopyButton
                    text={decoded.payloadJson ?? ''}
                    label="JWT payload"
                    onAnnounce={onAnnounce}
                  />
                </div>
                <textarea
                  id="jwt-payload"
                  className="code-textarea"
                  rows={8}
                  readOnly
                  spellCheck={false}
                  value={decoded.payloadJson ?? ''}
                />
              </div>
            </div>

            <div className="field-card">
              <div className="field-header">
                <span className="field-label">Signature Segment (Unverified)</span>
                <CopyButton
                  text={decoded.signature ?? ''}
                  label="JWT signature segment"
                  onAnnounce={onAnnounce}
                />
              </div>
              <code className="signature-preview">{decoded.signature}</code>
            </div>
          </>
        )}
      </div>
    </ToolShell>
  );
}
