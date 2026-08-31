import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useToastStore } from '@/features/chat/store/toastStore';
import { DESK_EXAMPLE } from '@/features/desk/deskExample';
import { deskFilename, deskToMarkdown, isDeskEmpty } from '@/features/desk/deskModel';
import { cn } from '@/lib/cn';
import { formatClock } from '@/lib/dates';
import type { Desk } from '@/types/domain';
import { Download, Plus, X } from 'lucide-react';

interface DeskPanelProps {
  title: string;
  desk: Desk;
  editable: boolean;
  isDistilling: boolean;
  onChange: (patch: Partial<Desk>) => void;
  onClose: () => void;
}

function downloadMarkdown(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function DeskPanel({
  title,
  desk,
  editable,
  isDistilling,
  onChange,
  onClose,
}: DeskPanelProps) {
  const push = useToastStore((state) => state.push);
  const empty = isDeskEmpty(desk);
  const fieldClass =
    'w-full resize-none rounded-md border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-line-strong focus:outline-none disabled:opacity-60';

  async function exportDesk() {
    const markdown = deskToMarkdown(title, desk);
    try {
      await navigator.clipboard.writeText(markdown);
      push({ tone: 'success', title: 'Desk copied as Markdown' });
    } catch {
      push({ tone: 'error', title: 'Could not copy the desk' });
    }
    downloadMarkdown(deskFilename(title), markdown);
  }

  return (
    <aside
      className={cn(
        'flex h-full min-h-0 w-full flex-col bg-surface',
        'max-md:fixed max-md:inset-0 max-md:z-30',
        'md:relative md:w-[min(42%,28rem)] md:border-l md:border-line',
      )}
      aria-label="Desk"
    >
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] tracking-[0.18em] text-ink-subtle uppercase">Workspace</p>
          <h2 className="font-serif text-2xl text-ink">The Desk</h2>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={empty && !isDistilling}
          onClick={() => void exportDesk()}
        >
          <Download size={14} />
          Export
        </Button>
        <IconButton label="Hide desk" className="md:hidden" onClick={onClose}>
          <X size={16} />
        </IconButton>
      </div>

      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {isDistilling ? (
          <p className="mb-4 text-sm text-ink-muted" aria-live="polite">
            Distilling the conversation into the desk…
          </p>
        ) : null}

        {empty && !isDistilling ? (
          <div className="mb-5">
            <p className="font-serif text-lg leading-snug text-ink-muted">
              {editable
                ? 'Talk it through, then Distill. The chat is the scratchpad; the desk is what you keep.'
                : 'Send a message, then Distill. Chat is thinking; this panel is the work.'}
            </p>
            <div className="mt-4 rounded-md border border-line bg-canvas px-3 py-3">
              <p className="text-[11px] tracking-[0.16em] text-ink-subtle uppercase">
                Example
              </p>
              <p className="mt-2 text-sm text-ink">{DESK_EXAMPLE.brief.split('\n')[0]}</p>
              <p className="mt-2 font-serif text-sm leading-6 text-ink-muted">
                {DESK_EXAMPLE.draft.split('\n').slice(0, 3).join(' ').replace(/\s+/g, ' ')}
              </p>
              <p className="mt-2 text-xs text-ink-subtle">
                Open “Session store decision” in the journal to see a full distilled desk.
              </p>
            </div>
          </div>
        ) : null}

        <label className="block">
          <span className="text-[11px] tracking-[0.16em] text-ink-subtle uppercase">Brief</span>
          <textarea
            aria-label="Brief"
            disabled={!editable || isDistilling}
            rows={5}
            value={desk.brief}
            placeholder="Goal, constraints, current best answer"
            onChange={(event) => onChange({ brief: event.target.value })}
            className={cn(fieldClass, 'mt-1.5 min-h-[7.5rem]')}
          />
        </label>

        <label className="mt-5 block">
          <span className="text-[11px] tracking-[0.16em] text-ink-subtle uppercase">Draft</span>
          <textarea
            aria-label="Draft"
            disabled={!editable || isDistilling}
            rows={12}
            value={desk.draft}
            placeholder="The email, plan, RFC, or decision you would copy out of here"
            onChange={(event) => onChange({ draft: event.target.value })}
            className={cn(fieldClass, 'mt-1.5 min-h-[16rem] font-serif text-[15px] leading-7')}
          />
        </label>

        <div className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] tracking-[0.16em] text-ink-subtle uppercase">
              Open questions
            </p>
            {editable ? (
              <button
                type="button"
                disabled={isDistilling}
                onClick={() => onChange({ questions: [...desk.questions, ''] })}
                className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink disabled:opacity-40"
              >
                <Plus size={12} />
                Add
              </button>
            ) : null}
          </div>
          {desk.questions.length === 0 ? (
            <p className="mt-2 text-sm text-ink-subtle">Nothing open yet.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {desk.questions.map((question, index) => (
                <li key={index} className="flex items-center gap-1.5">
                  <input
                    aria-label={`Question ${index + 1}`}
                    disabled={!editable || isDistilling}
                    value={question}
                    onChange={(event) => {
                      const questions = [...desk.questions];
                      questions[index] = event.target.value;
                      onChange({ questions });
                    }}
                    className={cn(fieldClass, 'h-9')}
                  />
                  {editable ? (
                    <IconButton
                      label={`Remove question ${index + 1}`}
                      className="size-8 shrink-0"
                      disabled={isDistilling}
                      onClick={() =>
                        onChange({
                          questions: desk.questions.filter((_, itemIndex) => itemIndex !== index),
                        })
                      }
                    >
                      <X size={13} />
                    </IconButton>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {desk.distilledAt ? (
        <p className="border-t border-line px-4 py-2 text-[11px] text-ink-subtle">
          Distilled {formatClock(desk.distilledAt)}
        </p>
      ) : null}
    </aside>
  );
}
