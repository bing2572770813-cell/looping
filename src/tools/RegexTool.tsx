import { useMemo, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { ToolShell } from '../components/ToolShell';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import type { ToolProps } from '../types/tool';
import {
  REGEX_PRESETS,
  runSafeRegex,
  type RegexFlag,
} from '../utils/regex';

const ALL_FLAGS: readonly { flag: RegexFlag; label: string }[] = [
  { flag: 'g', label: 'g (global)' },
  { flag: 'i', label: 'i (ignore case)' },
  { flag: 'm', label: 'm (multiline)' },
  { flag: 's', label: 's (dotAll)' },
];

export default function RegexTool({ onAnnounce, isPinned, onTogglePin }: ToolProps) {
  const defaultPreset = REGEX_PRESETS[0];
  const [pattern, setPattern] = useState<string>(defaultPreset.pattern);
  const [flags, setFlags] = useState<RegexFlag[]>([...defaultPreset.flags]);
  const [testText, setTestText] = useState<string>(defaultPreset.sampleText);

  const debouncedPattern = useDebouncedValue(pattern, 120);
  const debouncedText = useDebouncedValue(testText, 120);

  const result = useMemo(
    () => runSafeRegex(debouncedPattern, flags, debouncedText),
    [debouncedPattern, flags, debouncedText],
  );

  const toggleFlag = (flag: RegexFlag) => {
    setFlags((prev) =>
      prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag],
    );
  };

  const applyPreset = (presetId: string) => {
    const preset = REGEX_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setPattern(preset.pattern);
    setFlags([...preset.flags]);
    setTestText(preset.sampleText);
    onAnnounce(`Loaded ${preset.label} regex preset.`);
  };

  const handleLoadSample = () => {
    applyPreset('iso-date');
  };

  const handleClear = () => {
    setPattern('');
    setTestText('');
    onAnnounce('Cleared regex pattern and test text.');
  };

  const regexLiteral = pattern ? `/${pattern}/${flags.join('')}` : '';

  return (
    <ToolShell
      title="Regex Tester"
      description="Real-time match highlighting, capture groups inspection, flags (g, i, m, s), presets, and ReDoS-safe execution."
      isPinned={isPinned}
      onTogglePin={onTogglePin}
      onLoadSample={handleLoadSample}
      onClear={handleClear}
    >
      <div className="tool-panel-stack">
        <div className="preset-bar" role="group" aria-label="Common regex presets">
          <span className="preset-label">Presets:</span>
          {REGEX_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => applyPreset(preset.id)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="field-card">
          <div className="field-header">
            <label htmlFor="regex-pattern" className="field-label">
              Regular Expression Pattern
            </label>
            <CopyButton
              text={regexLiteral}
              label="regex literal"
              buttonText="Copy /pattern/flags"
              onAnnounce={onAnnounce}
            />
          </div>

          <div className="regex-input-row">
            <span className="regex-delim" aria-hidden="true">
              /
            </span>
            <input
              id="regex-pattern"
              type="text"
              className="code-input"
              spellCheck={false}
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="Enter regex pattern..."
            />
            <span className="regex-delim" aria-hidden="true">
              /{flags.join('')}
            </span>
          </div>

          <div className="flags-row" role="group" aria-label="Regular expression flags">
            {ALL_FLAGS.map(({ flag, label }) => {
              const active = flags.includes(flag);
              return (
                <button
                  key={flag}
                  type="button"
                  className={`btn btn-xs ${active ? 'btn-primary' : 'btn-secondary'}`}
                  aria-pressed={active}
                  onClick={() => toggleFlag(flag)}
                >
                  {label}
                </button>
              );
            })}
            <span className="field-meta">
              {result.ok
                ? `${result.matches.length} match${result.matches.length === 1 ? '' : 'es'} (${result.durationMs} ms)`
                : 'Guard active'}
            </span>
          </div>
        </div>

        {!result.ok && result.error && (
          <div className="error-box" role="alert">
            <strong>Regex Error / ReDoS Protection</strong>
            <p>{result.error}</p>
          </div>
        )}

        {result.warning && (
          <div className="warning-box" role="status">
            <strong>Execution Notice:</strong> {result.warning}
          </div>
        )}

        <div className="split-grid">
          <div className="field-card">
            <div className="field-header">
              <label htmlFor="regex-test-text" className="field-label">
                Test Input
              </label>
              <span className="field-meta">{testText.length.toLocaleString()} chars</span>
            </div>
            <textarea
              id="regex-test-text"
              className="code-textarea"
              rows={9}
              spellCheck={false}
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              placeholder="Enter text to test against your regular expression..."
            />
          </div>

          <div className="field-card">
            <div className="field-header">
              <h3 className="field-label">Highlighted Matches</h3>
              <CopyButton
                text={result.matches.map((m) => m.match).join('\n')}
                label="matched values"
                buttonText="Copy Matches"
                onAnnounce={onAnnounce}
                disabled={result.matches.length === 0}
              />
            </div>
            <div
              className="highlight-preview"
              aria-label="Highlighted match preview"
              tabIndex={0}
            >
              {result.segments.length === 0 ? (
                <span className="muted-text">Enter test text to see highlighted matches.</span>
              ) : (
                result.segments.map((seg, idx) =>
                  seg.isMatch ? (
                    <mark key={idx} className="regex-mark" title={`Match #${seg.matchOrder}`}>
                      {seg.text}
                    </mark>
                  ) : (
                    <span key={idx}>{seg.text}</span>
                  ),
                )
              )}
            </div>
          </div>
        </div>

        <div className="field-card">
          <div className="field-header">
            <h3 className="field-label">Matches &amp; Capture Groups ({result.matches.length})</h3>
          </div>
          {result.matches.length === 0 ? (
            <p className="muted-text">No matches found for the current pattern and flags.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Match</th>
                    <th scope="col">Range</th>
                    <th scope="col">Capture Groups</th>
                  </tr>
                </thead>
                <tbody>
                  {result.matches.slice(0, 100).map((m, idx) => {
                    const namedEntries = Object.entries(m.namedGroups);
                    return (
                      <tr key={`${m.index}-${idx}`}>
                        <td>{idx + 1}</td>
                        <td>
                          <code className="inline-code">{m.match || '(empty)'}</code>
                        </td>
                        <td>
                          {m.index}–{m.endIndex}
                        </td>
                        <td>
                          {m.groups.length === 0 && namedEntries.length === 0 ? (
                            <span className="muted-text">None</span>
                          ) : (
                            <div className="group-chips">
                              {m.groups.map((g, gIdx) => (
                                <span key={gIdx} className="chip">
                                  ${gIdx + 1}: <code>{g || '(empty)'}</code>
                                </span>
                              ))}
                              {namedEntries.map(([name, val]) => (
                                <span key={name} className="chip chip-named">
                                  {name}: <code>{val ?? '(undefined)'}</code>
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
}
