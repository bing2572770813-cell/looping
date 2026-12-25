import { useMemo, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { ToolShell } from '../components/ToolShell';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import type { ToolProps } from '../types/tool';
import {
  diffJson,
  formatJson,
  minifyJson,
  SAMPLE_JSON_LEFT,
  SAMPLE_JSON_RIGHT,
  validateJson,
} from '../utils/json';

type JsonMode = 'format' | 'diff';
type DiffLayout = 'side-by-side' | 'inline';

export default function JsonTool({ onAnnounce, isPinned, onTogglePin }: ToolProps) {
  const [mode, setMode] = useState<JsonMode>('format');
  const [rawInput, setRawInput] = useState<string>(SAMPLE_JSON_LEFT);
  const [indent, setIndent] = useState<2 | 4>(2);
  const [sortKeys, setSortKeys] = useState<boolean>(false);
  const [formatAction, setFormatAction] = useState<'pretty' | 'minify'>('pretty');

  const [leftInput, setLeftInput] = useState<string>(SAMPLE_JSON_LEFT);
  const [rightInput, setRightInput] = useState<string>(SAMPLE_JSON_RIGHT);
  const [diffLayout, setDiffLayout] = useState<DiffLayout>('side-by-side');
  const [diffSortKeys, setDiffSortKeys] = useState<boolean>(true);

  const debouncedRaw = useDebouncedValue(rawInput, 120);
  const debouncedLeft = useDebouncedValue(leftInput, 150);
  const debouncedRight = useDebouncedValue(rightInput, 150);

  const formatResult = useMemo(() => {
    if (!debouncedRaw.trim()) {
      return { ok: true as const, output: '', empty: true };
    }
    const res =
      formatAction === 'minify'
        ? minifyJson(debouncedRaw)
        : formatJson(debouncedRaw, indent, sortKeys);
    if (!res.ok) {
      return { ok: false as const, error: res.error, empty: false };
    }
    return { ok: true as const, output: res.output, empty: false };
  }, [debouncedRaw, formatAction, indent, sortKeys]);

  const validationSummary = useMemo(() => {
    if (!debouncedRaw.trim()) return null;
    return validateJson(debouncedRaw);
  }, [debouncedRaw]);

  const diffResult = useMemo(() => {
    if (mode !== 'diff') return null;
    if (!debouncedLeft.trim() && !debouncedRight.trim()) return null;
    return diffJson(debouncedLeft, debouncedRight, diffSortKeys);
  }, [mode, debouncedLeft, debouncedRight, diffSortKeys]);

  const handleLoadSample = () => {
    if (mode === 'format') {
      setRawInput(SAMPLE_JSON_LEFT);
      setFormatAction('pretty');
    } else {
      setLeftInput(SAMPLE_JSON_LEFT);
      setRightInput(SAMPLE_JSON_RIGHT);
    }
    onAnnounce('Loaded sample JSON data.');
  };

  const handleClear = () => {
    if (mode === 'format') {
      setRawInput('');
    } else {
      setLeftInput('');
      setRightInput('');
    }
    onAnnounce('Cleared JSON inputs.');
  };

  return (
    <ToolShell
      title="JSON Formatter & Diff"
      description="Format (2 or 4 spaces), minify, validate with line & column errors, and compare JSON side-by-side or inline."
      isPinned={isPinned}
      onTogglePin={onTogglePin}
      onLoadSample={handleLoadSample}
      onClear={handleClear}
    >
      <div className="segmented-tabs" role="tablist" aria-label="JSON tool mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'format'}
          className={`tab-btn ${mode === 'format' ? 'is-active' : ''}`}
          onClick={() => setMode('format')}
        >
          Format &amp; Validate
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'diff'}
          className={`tab-btn ${mode === 'diff' ? 'is-active' : ''}`}
          onClick={() => setMode('diff')}
        >
          JSON Diff
        </button>
      </div>

      {mode === 'format' ? (
        <div className="tool-panel-stack">
          <div className="controls-bar">
            <div className="control-group" role="group" aria-label="Output format">
              <button
                type="button"
                className={`btn btn-sm ${formatAction === 'pretty' && indent === 2 ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setFormatAction('pretty');
                  setIndent(2);
                }}
              >
                2 Spaces
              </button>
              <button
                type="button"
                className={`btn btn-sm ${formatAction === 'pretty' && indent === 4 ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setFormatAction('pretty');
                  setIndent(4);
                }}
              >
                4 Spaces
              </button>
              <button
                type="button"
                className={`btn btn-sm ${formatAction === 'minify' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFormatAction('minify')}
              >
                Minify
              </button>
            </div>

            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={sortKeys}
                onChange={(e) => setSortKeys(e.target.checked)}
                disabled={formatAction === 'minify'}
              />
              <span>Sort keys alphabetically</span>
            </label>

            {validationSummary && (
              <span
                className={`status-badge ${validationSummary.valid ? 'status-valid' : 'status-invalid'}`}
                role={validationSummary.valid ? 'status' : 'alert'}
              >
                {validationSummary.valid
                  ? 'Valid JSON'
                  : `Invalid at Line ${validationSummary.error?.line}, Col ${validationSummary.error?.column}`}
              </span>
            )}
          </div>

          <div className="split-grid">
            <div className="field-card">
              <div className="field-header">
                <label htmlFor="json-input" className="field-label">
                  Input JSON
                </label>
                <span className="field-meta">{rawInput.length.toLocaleString()} chars</span>
              </div>
              <textarea
                id="json-input"
                className="code-textarea"
                rows={14}
                spellCheck={false}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder='Paste JSON here, e.g. {"hello": "world"}'
              />
            </div>

            <div className="field-card">
              <div className="field-header">
                <label htmlFor="json-output" className="field-label">
                  {formatAction === 'minify' ? 'Minified Output' : `Formatted Output (${indent} spaces)`}
                </label>
                <CopyButton
                  text={formatResult.ok ? formatResult.output : ''}
                  label="formatted JSON"
                  onAnnounce={onAnnounce}
                />
              </div>

              {!formatResult.ok ? (
                <div className="error-box" role="alert">
                  <strong>
                    Syntax Error (Line {formatResult.error.line}, Column {formatResult.error.column})
                  </strong>
                  <p>{formatResult.error.message}</p>
                </div>
              ) : (
                <textarea
                  id="json-output"
                  className="code-textarea"
                  rows={14}
                  readOnly
                  spellCheck={false}
                  value={formatResult.output}
                  placeholder="Formatted JSON will appear here..."
                />
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="tool-panel-stack">
          <div className="controls-bar">
            <div className="control-group" role="group" aria-label="Diff view layout">
              <button
                type="button"
                className={`btn btn-sm ${diffLayout === 'side-by-side' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setDiffLayout('side-by-side')}
              >
                Side-by-Side
              </button>
              <button
                type="button"
                className={`btn btn-sm ${diffLayout === 'inline' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setDiffLayout('inline')}
              >
                Inline
              </button>
            </div>

            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={diffSortKeys}
                onChange={(e) => setDiffSortKeys(e.target.checked)}
              />
              <span>Normalize &amp; sort keys before diff</span>
            </label>

            {diffResult?.ok && (
              <div className="diff-stats" aria-live="polite">
                <span className="diff-stat-add">+{diffResult.addedCount} added</span>
                <span className="diff-stat-del">-{diffResult.removedCount} removed</span>
                <span className="diff-stat-eq">{diffResult.unchangedCount} unchanged</span>
              </div>
            )}
          </div>

          <div className="split-grid">
            <div className="field-card">
              <div className="field-header">
                <label htmlFor="json-diff-left" className="field-label">
                  Left JSON (Original)
                </label>
              </div>
              <textarea
                id="json-diff-left"
                className="code-textarea"
                rows={10}
                spellCheck={false}
                value={leftInput}
                onChange={(e) => setLeftInput(e.target.value)}
                placeholder="Original JSON..."
              />
            </div>

            <div className="field-card">
              <div className="field-header">
                <label htmlFor="json-diff-right" className="field-label">
                  Right JSON (Modified)
                </label>
              </div>
              <textarea
                id="json-diff-right"
                className="code-textarea"
                rows={10}
                spellCheck={false}
                value={rightInput}
                onChange={(e) => setRightInput(e.target.value)}
                placeholder="Modified JSON..."
              />
            </div>
          </div>

          {diffResult && !diffResult.ok && (
            <div className="error-box" role="alert">
              <strong>Cannot compute JSON diff</strong>
              <p>{diffResult.error}</p>
            </div>
          )}

          {diffResult && diffResult.ok && (
            <div className="field-card">
              <div className="field-header">
                <h3 className="field-label">
                  Diff Output ({diffLayout === 'side-by-side' ? 'Side-by-Side' : 'Inline'})
                </h3>
                <CopyButton
                  text={diffResult.lines
                    .map((l) => `${l.type === 'added' ? '+' : l.type === 'removed' ? '-' : ' '} ${l.content}`)
                    .join('\n')}
                  label="JSON diff"
                  onAnnounce={onAnnounce}
                />
              </div>

              {diffLayout === 'inline' ? (
                <div className="diff-viewer" role="region" aria-label="Inline JSON diff">
                  {diffResult.lines.map((line, idx) => (
                    <div key={idx} className={`diff-row diff-${line.type}`}>
                      <span className="diff-ln">{line.leftLineNumber ?? ''}</span>
                      <span className="diff-ln">{line.rightLineNumber ?? ''}</span>
                      <span className="diff-prefix" aria-hidden="true">
                        {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                      </span>
                      <code className="diff-code">{line.content}</code>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="diff-side-by-side" role="region" aria-label="Side-by-side JSON diff">
                  {diffResult.lines.map((line, idx) => (
                    <div key={idx} className="diff-sbs-row">
                      <div
                        className={`diff-sbs-cell ${
                          line.type === 'removed'
                            ? 'diff-removed'
                            : line.type === 'unchanged'
                              ? 'diff-unchanged'
                              : 'diff-empty'
                        }`}
                      >
                        <span className="diff-ln">{line.leftLineNumber ?? ''}</span>
                        <code className="diff-code">
                          {line.type === 'added' ? '' : line.content}
                        </code>
                      </div>
                      <div
                        className={`diff-sbs-cell ${
                          line.type === 'added'
                            ? 'diff-added'
                            : line.type === 'unchanged'
                              ? 'diff-unchanged'
                              : 'diff-empty'
                        }`}
                      >
                        <span className="diff-ln">{line.rightLineNumber ?? ''}</span>
                        <code className="diff-code">
                          {line.type === 'removed' ? '' : line.content}
                        </code>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
}
