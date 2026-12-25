import { useMemo, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { ToolShell } from '../components/ToolShell';
import type { ToolProps } from '../types/tool';
import {
  decodeBase64Utf8,
  decodeUrl,
  encodeBase64Utf8,
  encodeUrl,
} from '../utils/encoding';

type CodecKind = 'base64' | 'url';
type CodecDirection = 'encode' | 'decode';

const SAMPLE_BASE64_TEXT = 'Looping Toolbox — UTF-8 safe encoding! 🚀 café naïve';
const SAMPLE_URL_TEXT = 'https://looping.dev/search?q=privacy first & safe=100%&lang=en';

export default function CodecTool({ onAnnounce, isPinned, onTogglePin }: ToolProps) {
  const [codec, setCodec] = useState<CodecKind>('base64');
  const [direction, setDirection] = useState<CodecDirection>('encode');
  const [urlSafeBase64, setUrlSafeBase64] = useState<boolean>(false);
  const [input, setInput] = useState<string>(SAMPLE_BASE64_TEXT);

  const result = useMemo(() => {
    if (!input) {
      return { ok: true, output: '' };
    }
    if (codec === 'base64') {
      return direction === 'encode'
        ? encodeBase64Utf8(input, urlSafeBase64)
        : decodeBase64Utf8(input);
    }
    return direction === 'encode' ? encodeUrl(input) : decodeUrl(input);
  }, [codec, direction, input, urlSafeBase64]);

  const handleSwap = () => {
    if (!result.ok) return;
    setInput(result.output);
    setDirection((prev) => (prev === 'encode' ? 'decode' : 'encode'));
    onAnnounce('Swapped input and output.');
  };

  const handleLoadSample = () => {
    setDirection('encode');
    setInput(codec === 'base64' ? SAMPLE_BASE64_TEXT : SAMPLE_URL_TEXT);
    onAnnounce(`Loaded sample ${codec === 'base64' ? 'Base64' : 'URL'} data.`);
  };

  const handleClear = () => {
    setInput('');
    onAnnounce('Cleared codec input.');
  };

  return (
    <ToolShell
      title="Base64 & URL Codec"
      description="UTF-8 safe Base64 (standard & URL-safe) and percent-encoded URL encoding & decoding."
      isPinned={isPinned}
      onTogglePin={onTogglePin}
      onLoadSample={handleLoadSample}
      onClear={handleClear}
    >
      <div className="tool-panel-stack">
        <div className="controls-bar">
          <div className="segmented-tabs" role="tablist" aria-label="Codec type">
            <button
              type="button"
              role="tab"
              aria-selected={codec === 'base64'}
              className={`tab-btn ${codec === 'base64' ? 'is-active' : ''}`}
              onClick={() => setCodec('base64')}
            >
              Base64 (UTF-8)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={codec === 'url'}
              className={`tab-btn ${codec === 'url' ? 'is-active' : ''}`}
              onClick={() => setCodec('url')}
            >
              URL Encode / Decode
            </button>
          </div>

          <div className="control-group" role="group" aria-label="Transform direction">
            <button
              type="button"
              className={`btn btn-sm ${direction === 'encode' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setDirection('encode')}
            >
              Encode
            </button>
            <button
              type="button"
              className={`btn btn-sm ${direction === 'decode' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setDirection('decode')}
            >
              Decode
            </button>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={handleSwap}
              disabled={!result.ok || !result.output}
            >
              ⇄ Swap
            </button>
          </div>

          {codec === 'base64' && direction === 'encode' && (
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={urlSafeBase64}
                onChange={(e) => setUrlSafeBase64(e.target.checked)}
              />
              <span>URL-safe Base64 (RFC 4648)</span>
            </label>
          )}
        </div>

        <div className="split-grid">
          <div className="field-card">
            <div className="field-header">
              <label htmlFor="codec-input" className="field-label">
                {direction === 'encode' ? 'Plain Input' : 'Encoded Input'}
              </label>
              <span className="field-meta">{input.length.toLocaleString()} chars</span>
            </div>
            <textarea
              id="codec-input"
              className="code-textarea"
              rows={10}
              spellCheck={false}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                direction === 'encode'
                  ? 'Enter text to encode...'
                  : 'Paste encoded string to decode...'
              }
            />
          </div>

          <div className="field-card">
            <div className="field-header">
              <label htmlFor="codec-output" className="field-label">
                {direction === 'encode' ? 'Encoded Output' : 'Decoded Output'}
              </label>
              <CopyButton
                text={result.ok ? result.output : ''}
                label={`${codec} ${direction}d result`}
                onAnnounce={onAnnounce}
              />
            </div>

            {!result.ok ? (
              <div className="error-box" role="alert">
                <strong>Decode Error</strong>
                <p>{result.error}</p>
              </div>
            ) : (
              <textarea
                id="codec-output"
                className="code-textarea"
                rows={10}
                readOnly
                spellCheck={false}
                value={result.output}
                placeholder="Converted output will appear here..."
              />
            )}
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
