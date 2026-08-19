import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { Menu } from '@/components/ui/Menu';
import { Skeleton } from '@/components/ui/Skeleton';
import { useUiStore } from '@/features/chat/store/uiStore';
import {
  conversationKeys,
  useConversationList,
  useDeleteConversation,
} from '@/features/conversations/hooks/useConversations';
import { conversationRepository } from '@/features/conversations/services/conversationRepository';
import { groupByRecency } from '@/lib/dates';
import { cn } from '@/lib/cn';
import type { ConversationSummary } from '@/types/domain';
import { Ellipsis, Pencil, Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router-dom';

interface ConversationListProps {
  onNavigate?: () => void;
}

export function ConversationList({ onNavigate }: ConversationListProps) {
  const { data, isLoading, isError, refetch } = useConversationList();
  const query = useUiStore((state) => state.searchQuery)
    .trim()
    .toLowerCase();

  const filtered = useMemo(() => {
    const items = data ?? [];
    if (!query) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.preview.toLowerCase().includes(query),
    );
  }, [data, query]);

  const groups = useMemo(() => groupByRecency(filtered), [filtered]);

  if (isLoading) {
    return (
      <div className="space-y-2 px-2" aria-busy="true" aria-label="Loading conversations">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-5/6" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="px-3 py-2 text-sm text-ink-muted">
        Could not load conversations.
        <Button variant="ghost" size="sm" className="mt-2" onClick={() => void refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (filtered.length === 0) {
    return (
      <p className="px-3 py-6 text-sm text-ink-subtle">
        {query ? 'No conversations match that search.' : 'No conversations yet.'}
      </p>
    );
  }

  return (
    <nav aria-label="Conversations" className="space-y-5">
      {groups.map((group) => (
        <section key={group.label}>
          <h3 className="px-3 pb-1.5 text-[11px] font-medium tracking-[0.14em] text-ink-subtle uppercase">
            {group.label}
          </h3>
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.id}>
                <ConversationRow item={item} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}

function ConversationRow({
  item,
  onNavigate,
}: {
  item: ConversationSummary;
  onNavigate?: () => void;
}) {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const deleteConversation = useDeleteConversation();
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [title, setTitle] = useState(item.title);
  const active = conversationId === item.id;

  return (
    <div
      className={cn(
        'group relative flex items-center rounded-md',
        active ? 'bg-surface' : 'hover:bg-canvas-muted/80',
      )}
    >
      <NavLink
        to={`/chat/${item.id}`}
        onClick={onNavigate}
        className="min-w-0 flex-1 px-3 py-2"
        aria-current={active ? 'page' : undefined}
      >
        <span className="block truncate text-sm text-ink">{item.title}</span>
        <span className="mt-0.5 block truncate text-xs text-ink-subtle">
          {item.preview}
        </span>
      </NavLink>
      <div className="pr-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
        <Menu
          label="Conversation actions"
          trigger={
            <IconButton label={`Actions for ${item.title}`} className="size-8">
              <Ellipsis size={16} />
            </IconButton>
          }
          items={[
            {
              id: 'rename',
              label: 'Rename',
              icon: <Pencil size={14} />,
              onSelect: () => {
                setTitle(item.title);
                setRenameOpen(true);
              },
            },
            {
              id: 'delete',
              label: 'Delete',
              icon: <Trash2 size={14} />,
              danger: true,
              onSelect: () => setDeleteOpen(true),
            },
          ]}
        />
      </div>

      <Dialog
        open={renameOpen}
        title="Rename conversation"
        onClose={() => setRenameOpen(false)}
      >
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void conversationRepository.get(item.id).then(async (conversation) => {
              if (!conversation) return;
              const next = {
                ...conversation,
                title: title.trim() || conversation.title,
              };
              await conversationRepository.save(next);
              queryClient.setQueryData(conversationKeys.detail(next.id), next);
              await queryClient.invalidateQueries({ queryKey: conversationKeys.list() });
              setRenameOpen(false);
            });
          }}
        >
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink"
            aria-label="Conversation title"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRenameOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={deleteOpen}
        title="Delete conversation"
        description="This cannot be undone."
        onClose={() => setDeleteOpen(false)}
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              void deleteConversation.mutateAsync(item.id).then(() => {
                setDeleteOpen(false);
                if (active) navigate('/chat');
              });
            }}
          >
            Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
