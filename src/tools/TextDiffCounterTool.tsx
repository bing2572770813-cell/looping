import { useMemo, useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { ToolShell } from '../components/ToolShell';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import type { ToolProps } from '../types/tool';
import { computeLineDiff, computeTextStats } from '../utils/text';

const SAMPLE_LEFT_TEXT = `Looping Toolbox Release Checklist
1. Requirements analysis complete
2. Architecture documented
3. Client-side tools implemented
4. Manual verification`;

const SAMPLE_RIGHT_TEXT = `Looping Toolbox Release Checklist
1. Requirements analysis complete
2. Architecture documented
3. Client-side tools implemented
4. Automated Vitest & RTL suite passing
5. WCAG 2.2 AA contrast verified`;

export default function TextDiffCounterTool({
  onAnnounce,
  isPinned,
  onTogglePin,
}: ToolProps) {
  const [leftText, setLeftText] = useState<string>(SAMPLE_LEFT_TEXT);
  const [rightText, setRightText] = useState<string>(SAMPLE_RIGHT_TEXT);

  const debouncedLeft = useDebouncedValue(leftText, 140);
  const debouncedRight = useDebouncedValue(rightText, 140);

  const leftStats = useMemo(() => computeTextStats(leftText), [leftText]);
  const rightStats = useMemo(() => computeTextStats(rightText), [rightText]);
  const diff = useMemo(
    () => computeLineDiff(debouncedLeft, debouncedRight),
    [debouncedLeft, debouncedRight],
  );

  const handleLoadSample = () => {
    setLeftText(SAMPLE_LEFT_TEXT);
    setRightText(SAMPLE_RIGHT_TEXT);
    onAnnounce('Loaded sample text diff.');
  };

  const handleClear = () => {
    setLeftText('');
    setRightText('');
    onAnnounce('Cleared text diff inputs.');
  };

  const unifiedDiffText = diff.lines
    .map((l) => `${l.type === 'added' ? '+' : l.type === 'removed' ? '-' : ' '} ${l.content}`)
    .join('\n');

  return (
    <ToolShell
      title="Text Diff & Counter"
      description="Compare two text blocks line-by-line and measure real-time words, characters, lines, and UTF-8 bytes."
      isPinned={isPinned}
      onTogglePin={onTogglePin}
      onLoadSample={handleLoadSample}
      onClear={handleClear}
    >
      <div className="tool-panel-stack">
        <div className="split-grid">
          <div className="field-card">
            <div className="field-header">
              <label htmlFor="text-diff-left" className="field-label">
                Original Text (Left)
              </label>
              <CopyButton text={leftText} label="original text" onAnnounce={onAnnounce} />
            </div>
            <textarea
              id="text-diff-left"
              className="code-textarea"
              rows={9}
              value={leftText}
              onChange={(e) => setLeftText(e.target.value)}
              placeholder="Enter original text..."
            />
            <div className="stats-strip" aria-label="Original text statistics">
              <span><strong>{leftStats.words}</strong> words</span>
              <span><strong>{leftStats.characters}</strong> chars</span>
              <span><strong>{leftStats.bytes}</strong> bytes (UTF-8)</span>
              <span><strong>{leftStats.lines}</strong> lines</span>
            </div>
          </div>

          <div className="field-card">
            <div className="field-header">
              <label htmlFor="text-diff-right" className="field-label">
                Modified Text (Right)
              </label>
              <CopyButton text={rightText} label="modified text" onAnnounce={onAnnounce} />
            </div>
            <textarea
              id="text-diff-right"
              className="code-textarea"
              rows={9}
              value={rightText}
              onChange={(e) => setRightText(e.target.value)}
              placeholder="Enter modified text..."
            />
            <div className="stats-strip" aria-label="Modified text statistics">
              <span><strong>{rightStats.words}</strong> words</span>
              <span><strong>{rightStats.characters}</strong> chars</span>
              <span><strong>{rightStats.bytes}</strong> bytes (UTF-8)</span>
              <span><strong>{rightStats.lines}</strong> lines</span>
            </div>
          </div>
        </div>

        <div className="field-card">
          <div className="field-header">
            <div className="diff-header-left">
              <h3 className="field-label">Line-by-Line Diff</h3>
              <div className="diff-stats" aria-live="polite">
                <span className="diff-stat-add">+{diff.addedCount} added</span>
                <span className="diff-stat-del">-{diff.removedCount} removed</span>
                <span className="diff-stat-eq">{diff.unchangedCount} unchanged</span>
              </div>
            </div>
            <CopyButton
              text={unifiedDiffText}
              label="line diff"
              buttonText="Copy Diff"
              onAnnounce={onAnnounce}
            />
          </div>

          {diff.truncated && (
            <div className="warning-box" role="status">
              Large input detected: switched to fast line-by-line comparison to preserve performance.
            </div>
          )}

          {diff.lines.length === 0 ? (
            <p className="muted-text">Enter text in either editor to compare lines.</p>
          ) : (
            <div className="diff-viewer" role="region" aria-label="Line-by-line text diff">
              {diff.lines.map((line, idx) => (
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
          )}
        </div>
      </div>
    </ToolShell>
  );
}
