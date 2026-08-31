export type Role = 'user' | 'assistant';

export type MessageStatus = 'pending' | 'streaming' | 'complete' | 'error' | 'cancelled';

export type Feedback = 'like' | 'dislike';

export type ModelId = 'gpt' | 'claude' | 'gemini' | 'local';

export type ThemePreference = 'light' | 'dark' | 'system';

export type Density = 'comfortable' | 'compact';

export type ResponseStyle = 'concise' | 'balanced' | 'detailed';

export type AttachmentKind = 'text' | 'code' | 'image';

export type AttachmentStatus = 'reading' | 'ready' | 'error';

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: AttachmentKind;
  status: AttachmentStatus;
  textContent?: string;
  dataUrl?: string;
  error?: string;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  status: MessageStatus;
  attachments?: Attachment[];
  feedback?: Feedback | null;
  error?: string;
}

export interface Desk {
  brief: string;
  draft: string;
  questions: string[];
  updatedAt: number | null;
  distilledAt: number | null;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  modelId: ModelId;
  messages: Message[];
  desk: Desk;
}

export interface ConversationSummary {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  modelId: ModelId;
  preview: string;
}

export interface AppSettings {
  theme: ThemePreference;
  density: Density;
  defaultModelId: ModelId;
  streamingEnabled: boolean;
  temperature: number;
  responseStyle: ResponseStyle;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  density: 'comfortable',
  defaultModelId: 'gemini',
  streamingEnabled: true,
  temperature: 0.7,
  responseStyle: 'balanced',
};
