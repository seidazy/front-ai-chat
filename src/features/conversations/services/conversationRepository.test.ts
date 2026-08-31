import {
  conversationRepository,
  createConversation,
  createMessage,
} from '@/features/conversations/services/conversationRepository';
import { settingsRepository } from '@/features/settings/services/settingsRepository';
import { describe, expect, it } from 'vitest';

describe('persistence', () => {
  it('saves and loads a conversation', async () => {
    const conversation = createConversation({
      modelId: 'claude',
      title: 'Architecture notes',
      messages: [
        createMessage({
          role: 'user',
          content: 'Design a frontend architecture',
          status: 'complete',
        }),
      ],
    });

    await conversationRepository.save(conversation);
    const loaded = await conversationRepository.get(conversation.id);
    expect(loaded?.title).toBe('Architecture notes');
    expect(loaded?.messages[0]?.content).toContain('frontend architecture');
    expect(loaded?.desk.brief).toBe('');

    const listed = await conversationRepository.list();
    expect(listed.some((item) => item.id === conversation.id)).toBe(true);
  });

  it('keeps a distilled desk across reload', async () => {
    const conversation = createConversation({
      modelId: 'gemini',
      title: 'Session store',
    });
    conversation.desk = {
      brief: 'Choose Redis or Postgres.',
      draft: 'Use Postgres at this scale.',
      questions: ['Need TTL?'],
      updatedAt: Date.now(),
      distilledAt: Date.now(),
    };
    await conversationRepository.save(conversation);
    const loaded = await conversationRepository.get(conversation.id);
    expect(loaded?.desk.brief).toContain('Redis or Postgres');
    expect(loaded?.desk.questions).toEqual(['Need TTL?']);
  });

  it('restores settings after a reload-style read', async () => {
    await settingsRepository.save({
      theme: 'dark',
      density: 'compact',
      defaultModelId: 'gemini',
      streamingEnabled: false,
      temperature: 0.2,
      responseStyle: 'concise',
    });
    const loaded = await settingsRepository.get();
    expect(loaded.theme).toBe('dark');
    expect(loaded.defaultModelId).toBe('gemini');
    expect(loaded.streamingEnabled).toBe(false);
  });
});
