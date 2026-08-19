import { createMockProvider } from '@/services/ai/mockProvider';
import { describe, expect, it } from 'vitest';

describe('mock AI provider', () => {
  it('streams a response for a code prompt', async () => {
    const provider = createMockProvider({ chunkDelayMs: 0, thinkingMs: 0 });
    let output = '';
    for await (const event of provider.sendMessage({
      messages: [{ role: 'user', content: 'Generate a TypeScript function' }],
      modelId: 'gpt',
      temperature: 0.2,
      responseStyle: 'balanced',
    })) {
      if (event.type === 'delta') output += event.content;
    }
    expect(output).toContain('DeepPartial');
  });

  it('emits an error for the simulate-error command', async () => {
    const provider = createMockProvider({ chunkDelayMs: 0, thinkingMs: 0 });
    const events = [];
    for await (const event of provider.sendMessage({
      messages: [{ role: 'user', content: '/error' }],
      modelId: 'local',
      temperature: 0,
      responseStyle: 'concise',
    })) {
      events.push(event);
    }
    expect(events[0]).toMatchObject({ type: 'error' });
  });
});
