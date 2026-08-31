import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { ChatHeader } from '@/features/chat/components/ChatHeader';
import { Composer } from '@/features/chat/components/Composer';
import { EmptyState } from '@/features/chat/components/EmptyState';
import { MessageList } from '@/features/chat/components/MessageList';
import { useChatSession } from '@/features/chat/hooks/useChatSession';
import { useUiStore } from '@/features/chat/store/uiStore';
import { useDeleteConversation } from '@/features/conversations/hooks/useConversations';
import { DeskPanel } from '@/features/desk/components/DeskPanel';
import { canDistillMessages, emptyDesk } from '@/features/desk/deskModel';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { resolveLiveModel } from '@/services/ai/models';
import type { Attachment } from '@/types/domain';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

export function ChatPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const session = useChatSession(conversationId);
  const defaultModelId = useSettingsStore((state) => state.defaultModelId);
  const deleteConversation = useDeleteConversation();
  const deskOpen = useUiStore((state) => state.deskOpen);
  const toggleDesk = useUiStore((state) => state.toggleDesk);
  const setDeskOpen = useUiStore((state) => state.setDeskOpen);
  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [renameValue, setRenameValue] = useState('');

  const title = session.conversation?.title ?? 'New conversation';
  const modelId = resolveLiveModel(session.conversation?.modelId ?? defaultModelId);
  const messages = session.conversation?.messages ?? [];
  const isEmpty = messages.length === 0 && !session.isLoading;
  const canDistill = canDistillMessages(messages) && !session.isGenerating;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.shiftKey && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        toggleDesk();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleDesk]);

  function send(content: string, nextAttachments: Attachment[]) {
    void session.sendMessage(content, nextAttachments);
  }

  if (
    conversationId &&
    !session.isLoading &&
    !session.conversation &&
    !session.isGenerating
  ) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
        <h1 className="font-serif text-3xl">Conversation not found</h1>
        <p className="text-sm text-ink-muted">
          It may have been deleted, or the link is wrong.
        </p>
        <Button onClick={() => navigate('/chat')}>Start a new conversation</Button>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0">
      <div className="flex min-w-0 flex-1 flex-col">
        <ChatHeader
          title={title}
          modelId={modelId}
          deskOpen={deskOpen}
          canDistill={canDistill}
          isDistilling={session.isDistilling}
          onToggleDesk={toggleDesk}
          onDistill={() => void session.distill()}
          onModelChange={(next) => void session.updateModel(next)}
          onRename={() => {
            setRenameValue(title);
            setRenameOpen(true);
          }}
          onDelete={() => setDeleteOpen(true)}
          shareUrl={
            conversationId ? `${window.location.origin}/chat/${conversationId}` : undefined
          }
        />

        {conversationId && session.isLoading ? (
          <div
            className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-8"
            aria-busy="true"
          >
            <Skeleton className="h-20 w-2/3 ml-auto" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : isEmpty ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <EmptyState onPrompt={(prompt) => void session.sendMessage(prompt, [])} />
          </div>
        ) : (
          <MessageList
            messages={messages}
            conversationId={conversationId}
            onRetry={(id) => void session.retryAssistant(id)}
            onRegenerate={(id) => void session.regenerateAssistant(id)}
            onContinue={(id) => void session.continueAssistant(id)}
            onEdit={(id, content) => void session.editAndResend(id, content)}
            onDelete={(id) => void session.deleteMessage(id)}
            onFeedback={(id, value) => void session.setFeedback(id, value)}
          />
        )}

        <Composer
          value={draft}
          attachments={attachments}
          onValueChange={setDraft}
          onAttachmentsChange={setAttachments}
          isGenerating={session.isGenerating}
          disabled={session.isDistilling}
          onSend={send}
          onStop={session.stopGeneration}
        />
      </div>

      {deskOpen ? (
        <DeskPanel
          title={title}
          desk={session.conversation?.desk ?? emptyDesk()}
          editable={Boolean(session.conversation) && !session.isDistilling}
          isDistilling={session.isDistilling}
          onChange={(patch) => void session.updateDesk(patch)}
          onClose={() => setDeskOpen(false)}
        />
      ) : null}

      <Dialog
        open={renameOpen}
        title="Rename conversation"
        onClose={() => setRenameOpen(false)}
      >
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void session.renameConversation(renameValue);
            setRenameOpen(false);
          }}
        >
          <input
            value={renameValue}
            onChange={(event) => setRenameValue(event.target.value)}
            className="h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm"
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
              if (!conversationId) {
                setDeleteOpen(false);
                return;
              }
              void deleteConversation.mutateAsync(conversationId).then(() => {
                setDeleteOpen(false);
                navigate('/chat');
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
