import { IconButton } from '@/components/ui/IconButton';
import type { Message } from '@/types/domain';
import {
  Copy,
  FastForward,
  Pencil,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Undo2,
} from 'lucide-react';

interface MessageActionsProps {
  message: Message;
  onCopy: () => void;
  onRetry?: () => void;
  onRegenerate?: () => void;
  onContinue?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onFeedback?: (value: 'like' | 'dislike') => void;
}

export function MessageActions({
  message,
  onCopy,
  onRetry,
  onRegenerate,
  onContinue,
  onEdit,
  onDelete,
  onFeedback,
}: MessageActionsProps) {
  const isAssistant = message.role === 'assistant';

  return (
    <div className="flex flex-wrap items-center gap-0.5">
      <IconButton label="Copy message" className="size-8" onClick={onCopy}>
        <Copy size={14} />
      </IconButton>
      {isAssistant && message.status === 'error' && onRetry ? (
        <IconButton label="Retry response" className="size-8" onClick={onRetry}>
          <Undo2 size={14} />
        </IconButton>
      ) : null}
      {isAssistant && message.status === 'complete' && onRegenerate ? (
        <IconButton label="Regenerate" className="size-8" onClick={onRegenerate}>
          <RefreshCw size={14} />
        </IconButton>
      ) : null}
      {isAssistant && message.status === 'complete' && onContinue ? (
        <IconButton label="Continue response" className="size-8" onClick={onContinue}>
          <FastForward size={14} />
        </IconButton>
      ) : null}
      {isAssistant && onFeedback ? (
        <>
          <IconButton
            label="Like response"
            className="size-8"
            aria-pressed={message.feedback === 'like'}
            onClick={() => onFeedback('like')}
          >
            <ThumbsUp
              size={14}
              fill={message.feedback === 'like' ? 'currentColor' : 'none'}
            />
          </IconButton>
          <IconButton
            label="Dislike response"
            className="size-8"
            aria-pressed={message.feedback === 'dislike'}
            onClick={() => onFeedback('dislike')}
          >
            <ThumbsDown
              size={14}
              fill={message.feedback === 'dislike' ? 'currentColor' : 'none'}
            />
          </IconButton>
        </>
      ) : null}
      {!isAssistant && onEdit ? (
        <IconButton label="Edit and resend" className="size-8" onClick={onEdit}>
          <Pencil size={14} />
        </IconButton>
      ) : null}
      {!isAssistant && onDelete ? (
        <IconButton label="Delete message" className="size-8" onClick={onDelete}>
          <Trash2 size={14} />
        </IconButton>
      ) : null}
    </div>
  );
}
