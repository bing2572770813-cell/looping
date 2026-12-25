import { useState } from 'react';
import { CopyButton } from '../components/CopyButton';
import { ToolShell } from '../components/ToolShell';
import type { ToolProps } from '../types/tool';
import { generateUuidBatch } from '../utils/text';

export default function UuidGeneratorTool({ onAnnounce, isPinned, onTogglePin }: ToolProps) {
  const [count, setCount] = useState<number>(5);
  const [uppercase, setUppercase] = useState<boolean>(false);
  const [uuids, setUuids] = useState<string[]>(() => generateUuidBatch(5, false));

  const regenerate = (nextCount = count, nextUpper = uppercase) => {
    const batch = generateUuidBatch(nextCount, nextUpper);
    setUuids(batch);
    onAnnounce(`Generated ${batch.length} new UUID v4 value${batch.length === 1 ? '' : 's'}.`);
  };

  const handleLoadSample = () => {
    setCount(5);
    setUppercase(false);
    regenerate(5, false);
  };

  return (
    <ToolShell
      title="UUID v4 Generator"
      description="Generate cryptographically random RFC 4122 version 4 UUIDs using Web Crypto."
      isPinned={isPinned}
      onTogglePin={onTogglePin}
      onLoadSample={handleLoadSample}
      extraActions={
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => regenerate()}
        >
          Generate New
        </button>
      }
    >
      <div className="tool-panel-stack">
        <div className="field-card">
          <div className="controls-bar">
            <div className="control-inline">
              <label htmlFor="uuid-count" className="field-label">
                Quantity (1–20)
              </label>
              <input
                id="uuid-count"
                type="number"
                className="number-input"
                min={1}
                max={20}
                value={count}
                onChange={(e) => {
                  const parsed = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                  setCount(parsed);
                  setUuids(generateUuidBatch(parsed, uppercase));
                }}
              />
            </div>

            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={uppercase}
                onChange={(e) => {
                  const nextUpper = e.target.checked;
                  setUppercase(nextUpper);
                  setUuids((prev) =>
                    prev.map((id) => (nextUpper ? id.toUpperCase() : id.toLowerCase())),
                  );
                }}
              />
              <span>Uppercase</span>
            </label>

            <CopyButton
              text={uuids.join('\n')}
              label={`all ${uuids.length} UUIDs`}
              buttonText="Copy All"
              onAnnounce={onAnnounce}
            />
          </div>
        </div>

        <div className="field-card">
          <div className="field-header">
            <h3 className="field-label">Generated UUIDs ({uuids.length})</h3>
          </div>
          <ul className="uuid-list">
            {uuids.map((id, idx) => (
              <li key={`${id}-${idx}`} className="uuid-row">
                <code className="uuid-code">{id}</code>
                <CopyButton text={id} label={`UUID #${idx + 1}`} onAnnounce={onAnnounce} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ToolShell>
  );
}
