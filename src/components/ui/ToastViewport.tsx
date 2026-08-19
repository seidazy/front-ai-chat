import { useToastStore } from '@/features/chat/store/toastStore';
import { cn } from '@/lib/cn';
import { X } from 'lucide-react';
import { useEffect } from 'react';
import { IconButton } from './IconButton';

export function ToastViewport() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  return (
    <div className="pointer-events-none fixed right-3 bottom-3 z-50 flex w-[min(100%-1.5rem,22rem)] flex-col gap-2">
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          id={toast.id}
          title={toast.title}
          description={toast.description}
          tone={toast.tone}
          onDismiss={() => dismiss(toast.id)}
        />
      ))}
    </div>
  );
}

function ToastItem({
  id,
  title,
  description,
  tone,
  onDismiss,
}: {
  id: string;
  title: string;
  description?: string;
  tone: 'error' | 'success' | 'info';
  onDismiss: () => void;
}) {
  useEffect(() => {
    const timeout = window.setTimeout(onDismiss, 4200);
    return () => window.clearTimeout(timeout);
  }, [id, onDismiss]);

  return (
    <div
      role="status"
      className={cn(
        'pointer-events-auto rounded-md border border-line bg-surface p-3 shadow-[var(--shadow-soft)]',
        tone === 'error' && 'border-danger/30',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-ink">{title}</p>
          {description ? (
            <p className="mt-1 text-sm text-ink-muted">{description}</p>
          ) : null}
        </div>
        <IconButton label="Dismiss notification" className="size-7" onClick={onDismiss}>
          <X size={14} />
        </IconButton>
      </div>
    </div>
  );
}
