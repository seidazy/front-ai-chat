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

    const listed = await conversationRepository.list();
    expect(listed.some((item) => item.id === conversation.id)).toBe(true);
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
