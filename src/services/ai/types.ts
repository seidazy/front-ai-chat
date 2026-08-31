import type { Attachment, Desk, ModelId, ResponseStyle, Role } from '@/types/domain';

export type AIStreamEvent =
  | { type: 'delta'; content: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

export interface ChatTurn {
  role: Role;
  content: string;
}

export interface AIMessageInput {
  messages: ChatTurn[];
  modelId: ModelId;
  temperature: number;
  responseStyle: ResponseStyle;
  attachments?: Attachment[];
  desk?: Pick<Desk, 'brief' | 'draft' | 'questions'>;
}

export interface AIProvider {
  id: string;
  sendMessage(input: AIMessageInput, signal?: AbortSignal): AsyncIterable<AIStreamEvent>;
}
