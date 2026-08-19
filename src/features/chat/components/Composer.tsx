import { IconButton } from '@/components/ui/IconButton';
import { prepareAttachment } from '@/features/attachments/services/attachmentService';
import { cn } from '@/lib/cn';
import type { Attachment } from '@/types/domain';
import { FileText, Image as ImageIcon, Paperclip, Send, Square, X } from 'lucide-react';
import { useId, useRef, type ChangeEvent, type KeyboardEvent } from 'react';

interface ComposerProps {
  onSend: (content: string, attachments: Attachment[]) => void;
  onStop: () => void;
  isGenerating?: boolean;
  disabled?: boolean;
  value: string;
  attachments: Attachment[];
  onValueChange: (value: string) => void;
  onAttachmentsChange: (attachments: Attachment[]) => void;
}

export function Composer({
  onSend,
  onStop,
  isGenerating = false,
  disabled = false,
  value,
  attachments,
  onValueChange,
  onAttachmentsChange,
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const labelId = useId();
  const canSend =
    !disabled &&
    !isGenerating &&
    (value.trim().length > 0 || attachments.some((item) => item.status === 'ready'));

  function resize() {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = 'auto';
    node.style.height = `${Math.min(node.scrollHeight, 220)}px`;
  }

  function send() {
    if (!canSend) return;
    onSend(
      value,
      attachments.filter((item) => item.status === 'ready'),
    );
    onValueChange('');
    onAttachmentsChange([]);
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  }

  async function onFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = '';
    if (files.length === 0) return;
    const prepared = await Promise.all(files.map((file) => prepareAttachment(file)));
    onAttachmentsChange([...attachments, ...prepared]);
  }

  return (
    <div className="border-t border-line bg-canvas/90 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:px-6">
      <div className="mx-auto max-w-3xl rounded-lg border border-line bg-surface p-2 shadow-[var(--shadow-soft)]">
        {attachments.length > 0 ? (
          <ul className="mb-2 flex flex-wrap gap-2 px-1">
            {attachments.map((attachment) => (
              <li
                key={attachment.id}
                className="flex max-w-full items-center gap-2 rounded-md border border-line bg-canvas px-2 py-1 text-xs"
              >
                {attachment.kind === 'image' ? (
                  attachment.dataUrl ? (
                    <img
                      src={attachment.dataUrl}
                      alt=""
                      className="size-8 rounded-sm object-cover"
                    />
                  ) : (
                    <ImageIcon size={14} />
                  )
                ) : (
                  <FileText size={14} />
                )}
                <span className="truncate">{attachment.name}</span>
                {attachment.status === 'reading' ? (
                  <span className="text-ink-subtle">Reading…</span>
                ) : null}
                {attachment.status === 'error' ? (
                  <span className="text-danger">{attachment.error}</span>
                ) : null}
                <IconButton
                  label={`Remove ${attachment.name}`}
                  className="size-6"
                  onClick={() =>
                    onAttachmentsChange(
                      attachments.filter((item) => item.id !== attachment.id),
                    )
                  }
                >
                  <X size={12} />
                </IconButton>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex items-end gap-1">
          <input
            ref={fileRef}
            type="file"
            className="sr-only"
            multiple
            accept="image/*,.txt,.md,.csv,.json,.ts,.tsx,.js,.jsx,.py,.go,.rs,.css,.html,.yml,.yaml"
            onChange={(event) => void onFiles(event)}
          />
          <IconButton
            label="Attach files"
            disabled={disabled || isGenerating}
            onClick={() => fileRef.current?.click()}
          >
            <Paperclip size={16} />
          </IconButton>
          <label htmlFor={labelId} className="sr-only">
            Message
          </label>
          <textarea
            ref={textareaRef}
            id={labelId}
            rows={1}
            value={value}
            disabled={disabled}
            placeholder="Write a message"
            onChange={(event) => {
              onValueChange(event.target.value);
              resize();
            }}
            onInput={resize}
            onKeyDown={onKeyDown}
            className={cn(
              'max-h-[220px] min-h-11 flex-1 resize-none bg-transparent py-2.5 text-sm leading-6 text-ink',
              'placeholder:text-ink-subtle focus:outline-none disabled:opacity-50',
            )}
          />
          {isGenerating ? (
            <IconButton
              label="Stop generating"
              className="bg-ink text-accent-fg hover:bg-ink hover:text-accent-fg"
              onClick={onStop}
            >
              <Square size={13} fill="currentColor" />
            </IconButton>
          ) : (
            <IconButton
              label="Send message"
              disabled={!canSend}
              className="bg-accent text-accent-fg hover:bg-accent hover:text-accent-fg disabled:bg-canvas-muted disabled:text-ink-subtle"
              onClick={send}
            >
              <Send size={15} />
            </IconButton>
          )}
        </div>
        <p className="px-2 pt-1 text-[11px] text-ink-subtle">
          Enter to send · Shift + Enter for a new line
        </p>
      </div>
    </div>
  );
}
