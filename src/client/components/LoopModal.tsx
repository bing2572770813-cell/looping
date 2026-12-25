import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  CADENCE_LABELS,
  CATEGORY_LABELS,
  LOOP_CADENCES,
  LOOP_CATEGORIES,
  LOOP_PRIORITIES,
  PRIORITY_LABELS,
  type CreateLoopInput,
  type Loop,
  type LoopCadence,
  type LoopCategory,
  type LoopPriority,
} from '../../shared/types.js';
import {
  DESCRIPTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  validateCreateLoopInput,
} from '../../shared/validation.js';

interface LoopModalProps {
  open: boolean;
  editingLoop: Loop | null;
  submitting: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (input: CreateLoopInput) => Promise<void>;
}

export function LoopModal({
  open,
  editingLoop,
  submitting,
  serverError,
  onClose,
  onSubmit,
}: LoopModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<LoopCategory>('engineering');
  const [cadence, setCadence] = useState<LoopCadence>('daily');
  const [priority, setPriority] = useState<LoopPriority>('medium');
  const [validationError, setValidationError] = useState<string | null>(null);

  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingLoop) {
      setTitle(editingLoop.title);
      setDescription(editingLoop.description);
      setCategory(editingLoop.category);
      setCadence(editingLoop.cadence);
      setPriority(editingLoop.priority);
    } else {
      setTitle('');
      setDescription('');
      setCategory('engineering');
      setCadence('daily');
      setPriority('medium');
    }
    setValidationError(null);
    // Focus title input on open for keyboard accessibility
    const timer = window.setTimeout(() => {
      titleInputRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, editingLoop]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const checked = validateCreateLoopInput({
      title,
      description,
      category,
      cadence,
      priority,
    });
    if (!checked.ok) {
      setValidationError(checked.error);
      return;
    }
    setValidationError(null);
    await onSubmit(checked.value);
  };

  const displayError = validationError ?? serverError;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="loop-modal-title"
      >
        <div className="modal-header">
          <h2 id="loop-modal-title" className="modal-title">
            {editingLoop ? 'Edit Loop' : 'Create New Loop'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost"
            aria-label="Close dialog"
            disabled={submitting}
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          {displayError && (
            <div className="error-banner" role="alert">
              <span>{displayError}</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="modal-loop-title" className="field-label">
              Title <span aria-hidden="true">*</span>
            </label>
            <input
              ref={titleInputRef}
              id="modal-loop-title"
              name="title"
              type="text"
              className="input"
              required
              maxLength={TITLE_MAX_LENGTH}
              placeholder="e.g., Morning PR & Issue Triage"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <span className="field-hint">
              {title.trim().length}/{TITLE_MAX_LENGTH} characters
            </span>
          </div>

          <div className="field">
            <label htmlFor="modal-loop-description" className="field-label">
              Description
            </label>
            <textarea
              id="modal-loop-description"
              name="description"
              className="textarea"
              maxLength={DESCRIPTION_MAX_LENGTH}
              placeholder="What does completing this loop look like?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <span className="field-hint">
              {description.trim().length}/{DESCRIPTION_MAX_LENGTH} characters
            </span>
          </div>

          <div className="modal-grid">
            <div className="field">
              <label htmlFor="modal-loop-category" className="field-label">
                Category
              </label>
              <select
                id="modal-loop-category"
                name="category"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value as LoopCategory)}
              >
                {LOOP_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="modal-loop-cadence" className="field-label">
                Cadence
              </label>
              <select
                id="modal-loop-cadence"
                name="cadence"
                className="select"
                value={cadence}
                onChange={(e) => setCadence(e.target.value as LoopCadence)}
              >
                {LOOP_CADENCES.map((cad) => (
                  <option key={cad} value={cad}>
                    {CADENCE_LABELS[cad]}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="modal-loop-priority" className="field-label">
                Priority
              </label>
              <select
                id="modal-loop-priority"
                name="priority"
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as LoopPriority)}
              >
                {LOOP_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={submitting}
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? 'Saving...'
                : editingLoop
                  ? 'Save Changes'
                  : 'Create Loop'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
