import { conversationRepository } from '@/features/conversations/services/conversationRepository';
import { seedConversationsIfNeeded } from '@/features/conversations/services/seed';
import { PersistenceError } from '@/services/persistence/storage';
import type { Conversation } from '@/types/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const conversationKeys = {
  all: ['conversations'] as const,
  list: () => [...conversationKeys.all, 'list'] as const,
  detail: (id: string) => [...conversationKeys.all, 'detail', id] as const,
};

async function ensureSeeded() {
  await seedConversationsIfNeeded(
    () => conversationRepository.list(),
    (conversation) => conversationRepository.save(conversation),
  );
}

export function useConversationList() {
  return useQuery({
    queryKey: conversationKeys.list(),
    queryFn: async () => {
      await ensureSeeded();
      return conversationRepository.list();
    },
  });
}

export function useConversation(id: string | undefined) {
  return useQuery({
    queryKey: conversationKeys.detail(id ?? 'new'),
    queryFn: async () => {
      if (!id) return null;
      return conversationRepository.get(id);
    },
    enabled: Boolean(id),
  });
}

export function useSaveConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversation: Conversation) => {
      await conversationRepository.save(conversation);
      return conversation;
    },
    onSuccess: (conversation) => {
      queryClient.setQueryData(conversationKeys.detail(conversation.id), conversation);
      void queryClient.invalidateQueries({ queryKey: conversationKeys.list() });
    },
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await conversationRepository.delete(id);
      return id;
    },
    onSuccess: (id) => {
      queryClient.removeQueries({ queryKey: conversationKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: conversationKeys.list() });
    },
  });
}

export function getPersistenceMessage(error: unknown) {
  if (error instanceof PersistenceError) return error.message;
  return 'Something went wrong while saving.';
}
