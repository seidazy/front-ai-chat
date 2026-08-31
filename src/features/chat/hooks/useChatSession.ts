import {
  abortGeneration,
  clearGenerationController,
  startGenerationController,
} from '@/features/chat/hooks/generationController';
import { useStreamingStore } from '@/features/chat/store/streamingStore';
import { useToastStore } from '@/features/chat/store/toastStore';
import { useUiStore } from '@/features/chat/store/uiStore';
import {
  canDistillMessages,
  deskContextPayload,
  emptyDesk,
  normalizeDesk,
} from '@/features/desk/deskModel';
import {
  conversationKeys,
  getPersistenceMessage,
  useConversation,
} from '@/features/conversations/hooks/useConversations';
import {
  conversationRepository,
  createConversation,
  createMessage,
} from '@/features/conversations/services/conversationRepository';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { distillDesk } from '@/services/ai/deskGateway';
import { getAIProvider } from '@/services/ai/providerRegistry';
import type { Attachment, Conversation, Desk, Message, ModelId } from '@/types/domain';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError';
}

function withMessages(conversation: Conversation, messages: Message[]): Conversation {
  return { ...conversation, messages, updatedAt: Date.now() };
}

export function useChatSession(conversationId: string | undefined) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [createdId, setCreatedId] = useState<string | undefined>();
  const activeId = conversationId ?? createdId;
  const conversationQuery = useConversation(activeId);
  const [isDistilling, setIsDistilling] = useState(false);
  const phase = useStreamingStore((state) => state.phase);
  const streamingConversationId = useStreamingStore((state) => state.conversationId);
  const isGenerating =
    phase !== 'idle' && (!activeId || streamingConversationId === activeId);

  const persist = useCallback(
    async (conversation: Conversation) => {
      queryClient.setQueryData(conversationKeys.detail(conversation.id), conversation);
      setCreatedId(conversation.id);
      try {
        await conversationRepository.save(conversation);
        await queryClient.invalidateQueries({ queryKey: conversationKeys.list() });
      } catch (error) {
        useToastStore.getState().push({
          tone: 'error',
          title: 'Could not save conversation',
          description: getPersistenceMessage(error),
        });
      }
    },
    [queryClient],
  );

  const runGeneration = useCallback(
    async (conversation: Conversation, assistantId: string, prefix = '') => {
      const abort = startGenerationController();
      const streaming = useStreamingStore.getState();
      streaming.start({
        conversationId: conversation.id,
        assistantMessageId: assistantId,
      });
      if (prefix) streaming.append(prefix);

      const settings = useSettingsStore.getState();
      const provider = getAIProvider();
      let assembled = prefix;

      try {
        const turns = conversation.messages
          .filter((message) => message.id !== assistantId && message.status !== 'error')
          .map((message) => ({ role: message.role, content: message.content }));
        const lastUser = [...conversation.messages]
          .reverse()
          .find((message) => message.role === 'user');

        for await (const event of provider.sendMessage(
          {
            messages: turns,
            modelId: conversation.modelId,
            temperature: settings.temperature,
            responseStyle: settings.responseStyle,
            attachments: lastUser?.attachments,
            desk: deskContextPayload(conversation.desk ?? emptyDesk()),
          },
          abort.signal,
        )) {
          if (event.type === 'delta') {
            assembled += event.content;
            if (settings.streamingEnabled) {
              useStreamingStore.getState().append(event.content);
            }
          }
          if (event.type === 'error') {
            throw new Error(event.message);
          }
        }

        if (!settings.streamingEnabled) {
          useStreamingStore.getState().append(assembled.slice(prefix.length));
        }

        const latest =
          queryClient.getQueryData<Conversation>(
            conversationKeys.detail(conversation.id),
          ) ?? conversation;
        const completed = withMessages(
          latest,
          latest.messages.map((message) =>
            message.id === assistantId
              ? { ...message, content: assembled, status: 'complete' }
              : message,
          ),
        );
        await persist(completed);
        useStreamingStore.getState().flush();
        useStreamingStore.getState().reset();
      } catch (error) {
        const latest =
          queryClient.getQueryData<Conversation>(
            conversationKeys.detail(conversation.id),
          ) ?? conversation;
        const cancelled = isAbortError(error);
        const failed = withMessages(
          latest,
          latest.messages.map((message) =>
            message.id === assistantId
              ? {
                  ...message,
                  content: assembled,
                  status: cancelled ? 'cancelled' : 'error',
                  error: cancelled
                    ? undefined
                    : error instanceof Error
                      ? error.message
                      : 'Something went wrong.',
                }
              : message,
          ),
        );
        await persist(failed);
        useStreamingStore.getState().flush();
        useStreamingStore.getState().reset();
      } finally {
        clearGenerationController(abort);
      }
    },
    [persist, queryClient],
  );

  const sendMessage = useCallback(
    async (content: string, attachments: Attachment[]) => {
      const trimmed = content.trim();
      if (!trimmed && attachments.length === 0) return;
      if (isGenerating || isDistilling) return;

      const settings = useSettingsStore.getState();
      const existing = activeId
        ? (queryClient.getQueryData<Conversation>(conversationKeys.detail(activeId)) ??
          conversationQuery.data)
        : null;

      const userMessage = createMessage({
        role: 'user',
        content: trimmed,
        status: 'complete',
        attachments: attachments.length > 0 ? attachments : undefined,
      });
      const assistantMessage = createMessage({
        role: 'assistant',
        content: '',
        status: 'pending',
      });

      const conversation = existing
        ? withMessages(existing, [...existing.messages, userMessage, assistantMessage])
        : createConversation({
            modelId: settings.defaultModelId,
            messages: [userMessage, assistantMessage],
          });

      await persist(conversation);
      if (!existing) {
        navigate(`/chat/${conversation.id}`, { replace: true });
      }
      await runGeneration(conversation, assistantMessage.id);
    },
    [
      activeId,
      conversationQuery.data,
      isGenerating,
      isDistilling,
      navigate,
      persist,
      queryClient,
      runGeneration,
    ],
  );

  const stopGeneration = useCallback(() => {
    abortGeneration();
  }, []);

  const retryAssistant = useCallback(
    async (assistantId: string) => {
      const conversation = activeId
        ? queryClient.getQueryData<Conversation>(conversationKeys.detail(activeId))
        : null;
      if (!conversation || isGenerating || isDistilling) return;
      const reset = withMessages(
        conversation,
        conversation.messages.map((message) =>
          message.id === assistantId
            ? { ...message, content: '', status: 'pending', error: undefined }
            : message,
        ),
      );
      await persist(reset);
      await runGeneration(reset, assistantId);
    },
    [activeId, isDistilling, isGenerating, persist, queryClient, runGeneration],
  );

  const continueAssistant = useCallback(
    async (assistantId: string) => {
      const conversation = activeId
        ? queryClient.getQueryData<Conversation>(conversationKeys.detail(activeId))
        : null;
      if (!conversation || isGenerating || isDistilling) return;
      const current = conversation.messages.find((message) => message.id === assistantId);
      if (!current) return;

      const continueTurn = createMessage({
        role: 'user',
        content: 'Please continue from where you left off.',
        status: 'complete',
      });
      const hidden = withMessages(conversation, [...conversation.messages, continueTurn]);
      const reset = withMessages(
        conversation,
        conversation.messages.map((message) =>
          message.id === assistantId
            ? { ...message, status: 'pending', error: undefined }
            : message,
        ),
      );
      await persist(reset);
      await runGeneration(
        hidden,
        assistantId,
        current.content ? `${current.content}\n\n` : '',
      );
    },
    [activeId, isDistilling, isGenerating, persist, queryClient, runGeneration],
  );

  const editAndResend = useCallback(
    async (userMessageId: string, nextContent: string) => {
      const conversation = activeId
        ? queryClient.getQueryData<Conversation>(conversationKeys.detail(activeId))
        : null;
      if (!conversation || isGenerating || isDistilling) return;
      const index = conversation.messages.findIndex(
        (message) => message.id === userMessageId,
      );
      const target = conversation.messages[index];
      if (index < 0 || !target) return;
      const assistantMessage = createMessage({
        role: 'assistant',
        content: '',
        status: 'pending',
      });
      const next = withMessages(conversation, [
        ...conversation.messages.slice(0, index),
        { ...target, content: nextContent.trim() },
        assistantMessage,
      ]);
      await persist(next);
      await runGeneration(next, assistantMessage.id);
    },
    [activeId, isDistilling, isGenerating, persist, queryClient, runGeneration],
  );

  const deleteMessage = useCallback(
    async (messageId: string) => {
      const conversation = activeId
        ? queryClient.getQueryData<Conversation>(conversationKeys.detail(activeId))
        : null;
      if (!conversation || isGenerating || isDistilling) return;
      const index = conversation.messages.findIndex(
        (message) => message.id === messageId,
      );
      if (index < 0) return;
      const next = withMessages(conversation, conversation.messages.slice(0, index));
      await persist(next);
    },
    [activeId, isDistilling, isGenerating, persist, queryClient],
  );

  const setFeedback = useCallback(
    async (messageId: string, feedback: Message['feedback']) => {
      const conversation = activeId
        ? queryClient.getQueryData<Conversation>(conversationKeys.detail(activeId))
        : null;
      if (!conversation) return;
      const next = withMessages(
        conversation,
        conversation.messages.map((message) =>
          message.id === messageId
            ? { ...message, feedback: message.feedback === feedback ? null : feedback }
            : message,
        ),
      );
      await persist(next);
    },
    [activeId, persist, queryClient],
  );

  const updateDesk = useCallback(
    async (patch: Partial<Desk>) => {
      const conversation = activeId
        ? (queryClient.getQueryData<Conversation>(conversationKeys.detail(activeId)) ??
          conversationQuery.data)
        : null;
      if (!conversation || isDistilling) return;
      const now = Date.now();
      await persist({
        ...conversation,
        desk: normalizeDesk({
          ...conversation.desk,
          ...patch,
          updatedAt: now,
        }),
        updatedAt: now,
      });
    },
    [activeId, conversationQuery.data, isDistilling, persist, queryClient],
  );

  const distill = useCallback(async () => {
    const conversation = activeId
      ? (queryClient.getQueryData<Conversation>(conversationKeys.detail(activeId)) ??
        conversationQuery.data)
      : null;
    if (!conversation || isGenerating || isDistilling) return;
    if (!canDistillMessages(conversation.messages)) {
      useToastStore.getState().push({
        tone: 'error',
        title: 'Talk it through first',
        description: 'Send a message, then Distill it onto the desk.',
      });
      return;
    }

    setIsDistilling(true);
    useUiStore.getState().setDeskOpen(true);
    const settings = useSettingsStore.getState();
    try {
      const turns = conversation.messages
        .filter((message) => message.status !== 'error' && message.content.trim())
        .map((message) => ({ role: message.role, content: message.content }));
      const result = await distillDesk({
        messages: turns,
        desk: deskContextPayload(conversation.desk ?? emptyDesk()) ?? {
          brief: '',
          draft: '',
          questions: [],
        },
        temperature: settings.temperature,
        responseStyle: settings.responseStyle,
      });
      const latest =
        queryClient.getQueryData<Conversation>(conversationKeys.detail(conversation.id)) ??
        conversation;
      const now = Date.now();
      await persist({
        ...latest,
        desk: {
          brief: result.brief,
          draft: result.draft,
          questions: result.questions,
          updatedAt: now,
          distilledAt: now,
        },
        updatedAt: now,
      });
      useToastStore.getState().push({
        tone: 'success',
        title: 'Desk updated',
      });
    } catch (error) {
      if (isAbortError(error)) return;
      useToastStore.getState().push({
        tone: 'error',
        title: 'Could not distill',
        description: error instanceof Error ? error.message : 'Something went wrong.',
      });
    } finally {
      setIsDistilling(false);
    }
  }, [
    activeId,
    conversationQuery.data,
    isDistilling,
    isGenerating,
    persist,
    queryClient,
  ]);

  const updateModel = useCallback(
    async (modelId: ModelId) => {
      const conversation = activeId
        ? queryClient.getQueryData<Conversation>(conversationKeys.detail(activeId))
        : null;
      if (!conversation) {
        useSettingsStore.getState().update({ defaultModelId: modelId });
        return;
      }
      await persist({ ...conversation, modelId, updatedAt: Date.now() });
    },
    [activeId, persist, queryClient],
  );

  const renameConversation = useCallback(
    async (title: string) => {
      const conversation = activeId
        ? queryClient.getQueryData<Conversation>(conversationKeys.detail(activeId))
        : null;
      if (!conversation) return;
      await persist({ ...conversation, title: title.trim() || conversation.title });
    },
    [activeId, persist, queryClient],
  );

  return {
    conversation: conversationQuery.data ?? null,
    isLoading: conversationQuery.isLoading,
    isError: conversationQuery.isError,
    isGenerating,
    isDistilling,
    sendMessage,
    stopGeneration,
    retryAssistant,
    regenerateAssistant: retryAssistant,
    continueAssistant,
    editAndResend,
    deleteMessage,
    setFeedback,
    updateModel,
    updateDesk,
    distill,
    renameConversation,
  };
}
