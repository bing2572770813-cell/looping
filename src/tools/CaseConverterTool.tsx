import { useMemo, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { ToolShell } from '../components/ToolShell';
import type { ToolProps } from '../types/tool';
import { convertCases, type CaseConversions } from '../utils/text';

const SAMPLE_IDENTIFIER = 'get_userProfile-HTTPResponse v2';

const CASE_ORDER: readonly (keyof CaseConversions)[] = [
  'camelCase',
  'snake_case',
  'PascalCase',
  'kebab-case',
  'CONSTANT_CASE',
  'Title Case',
];

export default function CaseConverterTool({ onAnnounce, isPinned, onTogglePin }: ToolProps) {
  const [input, setInput] = useState<string>(SAMPLE_IDENTIFIER);

  const conversions = useMemo(() => convertCases(input), [input]);

  const handleLoadSample = () => {
    setInput(SAMPLE_IDENTIFIER);
    onAnnounce('Loaded sample identifier.');
  };

  const handleClear = () => {
    setInput('');
    onAnnounce('Cleared case converter input.');
  };

  return (
    <ToolShell
      title="Case & Naming Converter"
      description="Convert identifiers and phrases across camelCase, snake_case, PascalCase, kebab-case, CONSTANT_CASE, and Title Case."
      isPinned={isPinned}
      onTogglePin={onTogglePin}
      onLoadSample={handleLoadSample}
      onClear={handleClear}
    >
      <div className="tool-panel-stack">
        <div className="field-card">
          <div className="field-header">
            <label htmlFor="case-input" className="field-label">
              Input Identifier or Phrase
            </label>
            <span className="field-meta">{input.length} chars</span>
          </div>
          <input
            id="case-input"
            type="text"
            className="code-input"
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. userProfileResponse, fetch_api_token, my-component-name"
          />
        </div>

        <div className="kv-grid">
          {CASE_ORDER.map((caseKey) => {
            const value = conversions[caseKey];
            return (
              <div key={caseKey} className="kv-card">
                <div className="kv-card-top">
                  <span className="kv-label">{caseKey}</span>
                  <CopyButton
                    text={value}
                    label={caseKey}
                    onAnnounce={onAnnounce}
                  />
                </div>
                <code className="kv-value">{value || '—'}</code>
              </div>
            );
          })}
        </div>
      </div>
    </ToolShell>
  );
}
