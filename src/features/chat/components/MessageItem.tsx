import { Button } from '@/components/ui/Button';
import { MarkdownContent } from '@/features/chat/components/MarkdownContent';
import { MessageActions } from '@/features/chat/components/MessageActions';
import { ThinkingIndicator } from '@/features/chat/components/ThinkingIndicator';
import { formatClock } from '@/lib/dates';
import { cn } from '@/lib/cn';
import type { Attachment, Message } from '@/types/domain';
import { FileText, Image as ImageIcon } from 'lucide-react';
import { useState } from 'react';

interface MessageItemProps {
  message: Message;
  streaming?: boolean;
  thinking?: boolean;
  onRetry?: () => void;
  onRegenerate?: () => void;
  onContinue?: () => void;
  onEdit?: (content: string) => void;
  onDelete?: () => void;
  onFeedback?: (value: 'like' | 'dislike') => void;
}

export function MessageItem({
  message,
  streaming = false,
  thinking = false,
  onRetry,
  onRegenerate,
  onContinue,
  onEdit,
  onDelete,
  onFeedback,
}: MessageItemProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const isUser = message.role === 'user';

  async function copy() {
    await navigator.clipboard.writeText(message.content);
  }

  return (
    <article
      className={cn('group flex', isUser ? 'justify-end' : 'justify-start')}
      aria-label={isUser ? 'Your message' : 'Assistant message'}
    >
      <div className={cn('w-full max-w-[46rem]', isUser && 'sm:max-w-[36rem]')}>
        <div
          className={cn(
            'rounded-lg px-4 py-3',
            isUser ? 'bg-ink text-accent-fg' : 'bg-surface text-ink ring-1 ring-line',
          )}
        >
          {message.attachments && message.attachments.length > 0 ? (
            <ul className="mb-3 flex flex-wrap gap-2">
              {message.attachments.map((attachment) => (
                <AttachmentChip
                  key={attachment.id}
                  attachment={attachment}
                  inverted={isUser}
                />
              ))}
            </ul>
          ) : null}

          {thinking ? (
            <ThinkingIndicator />
          ) : editing ? (
            <form
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                onEdit?.(draft);
                setEditing(false);
              }}
            >
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                className="min-h-24 w-full rounded-md border border-line-strong bg-canvas p-2 text-sm text-ink"
                aria-label="Edit message"
              />
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Save and resend
                </Button>
              </div>
            </form>
          ) : isUser ? (
            <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
          ) : (
            <div className={cn(streaming && 'streaming-reply')}>
              <MarkdownContent content={message.content} streaming={streaming} />
              {streaming ? (
                <span className="streaming-caret" aria-hidden="true" />
              ) : null}
            </div>
          )}

          {message.status === 'error' ? (
            <div className="mt-3 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger">
              <p>Something went wrong.</p>
              <p className="mt-1 text-xs opacity-80">{message.error}</p>
              <div className="mt-2 flex gap-2">
                {onRetry ? (
                  <Button variant="secondary" size="sm" onClick={onRetry}>
                    Retry
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void navigator.clipboard.writeText(message.error ?? '')}
                >
                  Copy error details
                </Button>
              </div>
            </div>
          ) : null}

          {message.status === 'cancelled' ? (
            <p className="mt-3 text-sm text-ink-subtle">Generation stopped.</p>
          ) : null}
        </div>

        <div
          className={cn(
            'mt-1 flex items-center gap-2',
            isUser ? 'justify-end' : 'justify-start',
            'opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100',
          )}
        >
          <time
            className="text-[11px] text-ink-subtle"
            dateTime={new Date(message.createdAt).toISOString()}
          >
            {formatClock(message.createdAt)}
          </time>
          {!thinking ? (
            <MessageActions
              message={message}
              onCopy={() => void copy()}
              onRetry={onRetry}
              onRegenerate={onRegenerate}
              onContinue={onContinue}
              onEdit={onEdit ? () => setEditing(true) : undefined}
              onDelete={onDelete}
              onFeedback={onFeedback}
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}

function AttachmentChip({
  attachment,
  inverted,
}: {
  attachment: Attachment;
  inverted?: boolean;
}) {
  return (
    <li
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs',
        inverted ? 'bg-white/10' : 'bg-canvas-muted text-ink',
      )}
    >
      {attachment.kind === 'image' ? <ImageIcon size={12} /> : <FileText size={12} />}
      <span className="truncate">{attachment.name}</span>
    </li>
  );
}
