import { IconButton } from '@/components/ui/IconButton';
import { MessageItem } from '@/features/chat/components/MessageItem';
import { useAutoScroll } from '@/features/chat/hooks/useAutoScroll';
import { useStreamingStore } from '@/features/chat/store/streamingStore';
import type { Message } from '@/types/domain';
import { ArrowDown } from 'lucide-react';

interface MessageListProps {
  messages: Message[];
  conversationId?: string;
  onRetry: (id: string) => void;
  onRegenerate: (id: string) => void;
  onContinue: (id: string) => void;
  onEdit: (id: string, content: string) => void;
  onDelete: (id: string) => void;
  onFeedback: (id: string, value: 'like' | 'dislike') => void;
}

export function MessageList({
  messages,
  conversationId,
  onRetry,
  onRegenerate,
  onContinue,
  onEdit,
  onDelete,
  onFeedback,
}: MessageListProps) {
  const streaming = useStreamingStore();
  const rendered = messages.map((message) => {
    if (message.id !== streaming.assistantMessageId) return message;
    return {
      ...message,
      content: streaming.content,
      status: streaming.phase === 'thinking' ? 'pending' : 'streaming',
    } satisfies Message;
  });
  const { scrollerRef, showJump, scrollToBottom } = useAutoScroll(
    rendered.map((message) => message.content).join('|'),
  );

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={scrollerRef}
        className="scrollbar-thin h-full overflow-y-auto px-3 py-6 sm:px-6"
      >
        <div
          className="mx-auto flex max-w-3xl flex-col"
          style={{ gap: 'var(--message-gap, 1.25rem)' }}
        >
          {rendered.map((message) => (
            <MessageItem
              key={message.id}
              message={message}
              streaming={
                message.id === streaming.assistantMessageId &&
                streaming.phase === 'streaming'
              }
              thinking={
                message.id === streaming.assistantMessageId &&
                streaming.phase === 'thinking'
              }
              onRetry={() => onRetry(message.id)}
              onRegenerate={() => onRegenerate(message.id)}
              onContinue={() => onContinue(message.id)}
              onEdit={(content) => onEdit(message.id, content)}
              onDelete={() => onDelete(message.id)}
              onFeedback={(value) => onFeedback(message.id, value)}
            />
          ))}
        </div>
      </div>
      {showJump ? (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
          <IconButton
            label="Jump to latest message"
            className="size-10 border border-line bg-surface shadow-[var(--shadow-soft)]"
            onClick={() => scrollToBottom()}
          >
            <ArrowDown size={16} />
          </IconButton>
        </div>
      ) : null}
      <span className="sr-only" aria-live="polite">
        {streaming.phase === 'thinking' && streaming.conversationId === conversationId
          ? 'Assistant is thinking'
          : streaming.phase === 'streaming'
            ? 'Assistant is writing'
            : ''}
      </span>
    </div>
  );
}
