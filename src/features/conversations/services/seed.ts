import { createMessage } from '@/features/conversations/services/conversationRepository';
import { STORAGE_KEYS, writeJson } from '@/services/persistence/storage';
import type { Conversation } from '@/types/domain';

function hoursAgo(hours: number) {
  return Date.now() - hours * 60 * 60 * 1000;
}

export function buildSeedConversations(): Conversation[] {
  return [
    {
      id: 'convo_seed_rsc',
      title: 'Explain React Server Components',
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(4),
      modelId: 'claude',
      messages: [
        createMessage({
          role: 'user',
          content: 'Explain React Server Components like I am shipping a production app.',
          status: 'complete',
          createdAt: hoursAgo(5),
        }),
        createMessage({
          role: 'assistant',
          content: `React Server Components split work by **where it should run**, not by whether it looks like a component.

- The server can read data and keep secrets.
- The client still owns interactivity: input, streaming, optimistic UI.

A chat workspace is a clean example: the composer has to stay on the client, while conversation metadata could later be rendered from a backend.`,
          status: 'complete',
          createdAt: hoursAgo(4),
        }),
      ],
    },
    {
      id: 'convo_seed_ts',
      title: 'Build a TypeScript utility',
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(28),
      modelId: 'gpt',
      messages: [
        createMessage({
          role: 'user',
          content:
            'Build a TypeScript utility for DeepPartial and defined-value picking.',
          status: 'complete',
          createdAt: hoursAgo(30),
        }),
        createMessage({
          role: 'assistant',
          content: `\`\`\`typescript
type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};
\`\`\`

Keep utilities like this boring. They should be easy to test and hard to misuse.`,
          status: 'complete',
          createdAt: hoursAgo(28),
        }),
      ],
    },
  ];
}

export async function seedConversationsIfNeeded(
  list: () => Promise<{ length: number }>,
  save: (conversation: Conversation) => Promise<void>,
) {
  if (localStorage.getItem(STORAGE_KEYS.seeded)) return;
  const existing = await list();
  if (existing.length > 0) {
    writeJson(STORAGE_KEYS.seeded, true);
    return;
  }
  writeJson(STORAGE_KEYS.seeded, true);
  await Promise.all(buildSeedConversations().map((conversation) => save(conversation)));
}
