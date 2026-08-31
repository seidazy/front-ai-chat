import { IconButton } from '@/components/ui/IconButton';
import { Menu } from '@/components/ui/Menu';
import { ModelSelector } from '@/features/chat/components/ModelSelector';
import { useToastStore } from '@/features/chat/store/toastStore';
import type { ModelId } from '@/types/domain';
import { Ellipsis, NotebookPen, Pencil, Share2, Sparkles, Trash2 } from 'lucide-react';

interface ChatHeaderProps {
  title: string;
  modelId: ModelId;
  deskOpen: boolean;
  canDistill: boolean;
  isDistilling: boolean;
  onToggleDesk: () => void;
  onDistill: () => void;
  onModelChange: (modelId: ModelId) => void;
  onRename: () => void;
  onDelete: () => void;
  shareUrl?: string;
}

export function ChatHeader({
  title,
  modelId,
  deskOpen,
  canDistill,
  isDistilling,
  onToggleDesk,
  onDistill,
  onModelChange,
  onRename,
  onDelete,
  shareUrl,
}: ChatHeaderProps) {
  const push = useToastStore((state) => state.push);

  return (
    <header className="flex items-center gap-2 border-b border-line bg-canvas/80 px-3 py-2 backdrop-blur-sm sm:px-5">
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-serif text-xl text-ink sm:text-2xl">{title}</h1>
      </div>
      <button
        type="button"
        aria-label={isDistilling ? 'Distilling' : 'Distill'}
        onClick={onDistill}
        disabled={!canDistill || isDistilling}
        className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-accent hover:bg-accent-soft disabled:opacity-40"
      >
        <Sparkles size={14} aria-hidden="true" />
        <span className="hidden sm:inline">{isDistilling ? 'Distilling…' : 'Distill'}</span>
      </button>
      <IconButton
        label={deskOpen ? 'Hide desk' : 'Show desk'}
        aria-pressed={deskOpen}
        onClick={onToggleDesk}
      >
        <NotebookPen size={16} />
      </IconButton>
      <ModelSelector value={modelId} onChange={onModelChange} />
      {shareUrl ? (
        <IconButton
          label="Copy conversation link"
          className="hidden sm:inline-flex"
          onClick={async () => {
            await navigator.clipboard.writeText(shareUrl);
            push({ tone: 'success', title: 'Link copied' });
          }}
        >
          <Share2 size={16} />
        </IconButton>
      ) : null}
      <Menu
        label="Conversation actions"
        trigger={
          <IconButton label="Conversation actions">
            <Ellipsis size={16} />
          </IconButton>
        }
        items={[
          {
            id: 'rename',
            label: 'Rename',
            icon: <Pencil size={14} />,
            onSelect: onRename,
          },
          {
            id: 'share',
            label: 'Copy link',
            icon: <Share2 size={14} />,
            onSelect: () => {
              if (!shareUrl) return;
              void navigator.clipboard.writeText(shareUrl).then(() => {
                push({ tone: 'success', title: 'Link copied' });
              });
            },
          },
          {
            id: 'delete',
            label: 'Delete',
            icon: <Trash2 size={14} />,
            danger: true,
            onSelect: onDelete,
          },
        ]}
      />
    </header>
  );
}
