import { getModel, MODELS } from '@/services/ai/models';
import type { ModelId } from '@/types/domain';
import { ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

interface ModelSelectorProps {
  value: ModelId;
  onChange: (modelId: ModelId) => void;
  disabled?: boolean;
}

export function ModelSelector({ value, onChange, disabled }: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const selected = getModel(value);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId}
        className="inline-flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-3 text-sm text-ink hover:bg-canvas-muted disabled:opacity-50"
        onClick={() => setOpen((valueOpen) => !valueOpen)}
      >
        <span id={labelId} className="text-ink-subtle">
          Model
        </span>
        <span className="font-medium">{selected?.label}</span>
        <ChevronDown size={14} />
      </button>
      {open ? (
        <ul
          role="listbox"
          aria-label="AI model"
          className="absolute right-0 z-20 mt-1 w-64 rounded-md border border-line bg-surface p-1 shadow-[var(--shadow-soft)]"
        >
          {MODELS.map((model) => (
            <li key={model.id} role="none">
              <button
                type="button"
                role="option"
                aria-selected={model.id === value}
                disabled={!model.available}
                className="flex w-full flex-col rounded-sm px-3 py-2 text-left hover:bg-canvas-muted disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
                onClick={() => {
                  if (!model.available) return;
                  onChange(model.id);
                  setOpen(false);
                }}
              >
                <span className="text-sm text-ink">{model.label}</span>
                <span className="text-xs text-ink-muted">
                  {model.available ? model.description : 'Available later'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
