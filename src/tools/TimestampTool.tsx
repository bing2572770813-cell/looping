import { useMemo, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { ToolShell } from '../components/ToolShell';
import type { ToolProps } from '../types/tool';
import { convertTimestamp } from '../utils/encoding';

export default function TimestampTool({ onAnnounce, isPinned, onTogglePin }: ToolProps) {
  const [input, setInput] = useState<string>('1735113600');
  const [unit, setUnit] = useState<'auto' | 'seconds' | 'milliseconds'>('auto');

  const result = useMemo(() => convertTimestamp(input, unit), [input, unit]);

  const handleUseNow = () => {
    const nowSec = Math.floor(Date.now() / 1000);
    setInput(String(nowSec));
    setUnit('auto');
    onAnnounce('Set timestamp to current Unix time.');
  };

  const handleLoadSample = () => {
    setInput('2026-12-24T18:30:00.000Z');
    setUnit('auto');
    onAnnounce('Loaded sample ISO 8601 timestamp.');
  };

  const handleClear = () => {
    setInput('');
    onAnnounce('Cleared timestamp input.');
  };

  return (
    <ToolShell
      title="Timestamp Converter"
      description="Convert Unix timestamps (seconds or milliseconds) to and from ISO 8601 UTC and local date/time."
      isPinned={isPinned}
      onTogglePin={onTogglePin}
      onLoadSample={handleLoadSample}
      onClear={handleClear}
      extraActions={
        <button type="button" className="btn btn-primary btn-sm" onClick={handleUseNow}>
          Now
        </button>
      }
    >
      <div className="tool-panel-stack">
        <div className="field-card">
          <div className="controls-bar">
            <div className="flex-grow">
              <label htmlFor="timestamp-input" className="field-label">
                Unix Timestamp or ISO / Date String
              </label>
              <input
                id="timestamp-input"
                type="text"
                className="code-input"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g. 1735113600, 1735113600000, or 2026-12-24T18:30:00Z"
              />
            </div>

            <div>
              <label htmlFor="timestamp-unit" className="field-label">
                Numeric Unit
              </label>
              <select
                id="timestamp-unit"
                className="select-input"
                value={unit}
                onChange={(e) =>
                  setUnit(e.target.value as 'auto' | 'seconds' | 'milliseconds')
                }
              >
                <option value="auto">Auto-detect (s / ms)</option>
                <option value="seconds">Seconds</option>
                <option value="milliseconds">Milliseconds</option>
              </select>
            </div>
          </div>
        </div>

        {!result.ok ? (
          <div className="error-box" role="alert">
            <strong>Invalid Timestamp</strong>
            <p>{result.error}</p>
          </div>
        ) : (
          <div className="kv-grid">
            <div className="kv-card">
              <div className="kv-card-top">
                <span className="kv-label">ISO 8601 (UTC)</span>
                <CopyButton
                  text={result.isoUtc ?? ''}
                  label="ISO 8601 UTC date"
                  onAnnounce={onAnnounce}
                />
              </div>
              <code className="kv-value">{result.isoUtc}</code>
            </div>

            <div className="kv-card">
              <div className="kv-card-top">
                <span className="kv-label">Local Date &amp; Time</span>
                <CopyButton
                  text={result.localFormatted ?? ''}
                  label="local date and time"
                  onAnnounce={onAnnounce}
                />
              </div>
              <code className="kv-value">{result.localFormatted}</code>
            </div>

            <div className="kv-card">
              <div className="kv-card-top">
                <span className="kv-label">Unix Timestamp (Seconds)</span>
                <CopyButton
                  text={String(result.unixSeconds ?? '')}
                  label="Unix seconds"
                  onAnnounce={onAnnounce}
                />
              </div>
              <code className="kv-value">{result.unixSeconds}</code>
            </div>

            <div className="kv-card">
              <div className="kv-card-top">
                <span className="kv-label">Unix Timestamp (Milliseconds)</span>
                <CopyButton
                  text={String(result.unixMilliseconds ?? '')}
                  label="Unix milliseconds"
                  onAnnounce={onAnnounce}
                />
              </div>
              <code className="kv-value">{result.unixMilliseconds}</code>
            </div>

            <div className="kv-card kv-card-wide">
              <div className="kv-card-top">
                <span className="kv-label">Relative Time</span>
              </div>
              <span className="kv-value">{result.relative}</span>
            </div>
          </div>
        )}
      </div>
    </ToolShell>
  );
}
