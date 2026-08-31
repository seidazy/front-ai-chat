import { emptyDesk, normalizeDesk } from '@/features/desk/deskModel';
import { createId } from '@/lib/ids';
import { generateConversationTitle } from '@/lib/text';
import { STORAGE_KEYS, readJson, writeJson } from '@/services/persistence/storage';
import type { Conversation, ConversationSummary, Message, ModelId } from '@/types/domain';

export interface ConversationRepository {
  list(): Promise<ConversationSummary[]>;
  get(id: string): Promise<Conversation | null>;
  save(conversation: Conversation): Promise<void>;
  delete(id: string): Promise<void>;
}

interface ConversationStoreShape {
  conversations: Record<string, Conversation>;
}

function emptyStore(): ConversationStoreShape {
  return { conversations: {} };
}

export function normalizeConversation(conversation: Conversation): Conversation {
  return {
    ...conversation,
    messages: conversation.messages ?? [],
    desk: normalizeDesk(conversation.desk),
  };
}

function toSummary(conversation: Conversation): ConversationSummary {
  const last = conversation.messages.at(-1);
  return {
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    modelId: conversation.modelId,
    preview: last?.content.replace(/\s+/g, ' ').slice(0, 90) ?? 'No messages yet',
  };
}

function readStore() {
  return readJson<ConversationStoreShape>(STORAGE_KEYS.conversations, emptyStore());
}

function writeStore(store: ConversationStoreShape) {
  writeJson(STORAGE_KEYS.conversations, store);
}

export function createConversation(input: {
  modelId: ModelId;
  title?: string;
  messages?: Message[];
}): Conversation {
  const now = Date.now();
  return {
    id: createId('convo'),
    title: input.title ?? 'New conversation',
    createdAt: now,
    updatedAt: now,
    modelId: input.modelId,
    messages: input.messages ?? [],
    desk: emptyDesk(),
  };
}

export function createMessage(
  input: Omit<Message, 'id' | 'createdAt'> & { createdAt?: number },
): Message {
  return {
    ...input,
    id: createId('msg'),
    createdAt: input.createdAt ?? Date.now(),
  };
}

export const conversationRepository: ConversationRepository = {
  async list() {
    const store = readStore();
    return Object.values(store.conversations)
      .map(normalizeConversation)
      .map(toSummary)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },

  async get(id) {
    const store = readStore();
    const conversation = store.conversations[id];
    return conversation ? normalizeConversation(conversation) : null;
  },

  async save(conversation) {
    const store = readStore();
    const titled =
      conversation.title === 'New conversation' && conversation.messages[0]
        ? {
            ...conversation,
            title: generateConversationTitle(conversation.messages[0].content),
          }
        : conversation;
    store.conversations[titled.id] = normalizeConversation(titled);
    writeStore(store);
  },

  async delete(id) {
    const store = readStore();
    delete store.conversations[id];
    writeStore(store);
  },
};
