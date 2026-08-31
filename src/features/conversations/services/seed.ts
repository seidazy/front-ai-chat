import { createMessage } from '@/features/conversations/services/conversationRepository';
import {
  DESK_EXAMPLE,
  DESK_EXAMPLE_CONVERSATION_ID,
} from '@/features/desk/deskExample';
import { emptyDesk } from '@/features/desk/deskModel';
import { STORAGE_KEYS, writeJson } from '@/services/persistence/storage';
import type { Conversation } from '@/types/domain';

function hoursAgo(hours: number) {
  return Date.now() - hours * 60 * 60 * 1000;
}

function buildDeskExampleConversation(): Conversation {
  return {
    id: DESK_EXAMPLE_CONVERSATION_ID,
    title: 'Session store decision',
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(1),
    modelId: 'gemini',
    messages: [
      createMessage({
        role: 'user',
        content:
          'Help me decide between Redis and Postgres for sessions. We have about 50k users.',
        status: 'complete',
        createdAt: hoursAgo(2),
      }),
      createMessage({
        role: 'assistant',
        content: `Both work. Redis is fast and has TTL built in. Postgres is simpler if you already run it, and 50k users is not a scale argument by itself.

I would not introduce Redis until session reads are a measured hotspot.`,
        status: 'complete',
        createdAt: hoursAgo(2),
      }),
      createMessage({
        role: 'user',
        content: 'We already have Postgres. I need something I can paste into an RFC.',
        status: 'complete',
        createdAt: hoursAgo(1),
      }),
      createMessage({
        role: 'assistant',
        content: `Then start with Postgres. Keep a small session store interface so Redis can be added later without rewriting auth.

I distilled the recommendation onto the desk — edit it there, then Distill again if the constraints change.`,
        status: 'complete',
        createdAt: hoursAgo(1),
      }),
    ],
    desk: {
      ...DESK_EXAMPLE,
      updatedAt: hoursAgo(1),
      distilledAt: hoursAgo(1),
    },
  };
}

export function buildSeedConversations(): Conversation[] {
  return [
    buildDeskExampleConversation(),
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
      desk: {
        brief:
          'Explain React Server Components for someone shipping production: where work should run, and what must stay on the client.',
        draft: `## Recommendation

Use Server Components for data and secrets. Keep interactivity — input, streaming, optimistic UI — on the client.

A chat workspace is a clean split: conversation metadata could later come from a backend; the composer cannot.`,
        questions: ['Which data can move off the client first?'],
        updatedAt: hoursAgo(4),
        distilledAt: hoursAgo(4),
      },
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
      desk: emptyDesk(),
    },
  ];
}

export async function seedConversationsIfNeeded(
  list: () => Promise<Array<{ id: string }>>,
  save: (conversation: Conversation) => Promise<void>,
) {
  const existing = await list();
  if (!localStorage.getItem(STORAGE_KEYS.seeded)) {
    if (existing.length === 0) {
      await Promise.all(buildSeedConversations().map((conversation) => save(conversation)));
    }
    writeJson(STORAGE_KEYS.seeded, true);
  }

  const latest = await list();
  if (!latest.some((item) => item.id === DESK_EXAMPLE_CONVERSATION_ID)) {
    await save(buildDeskExampleConversation());
  }
}
