import {
  canDistillMessages,
  deskFilename,
  deskToMarkdown,
  emptyDesk,
  isDeskEmpty,
  normalizeDesk,
  parseDistillPayload,
} from '@/features/desk/deskModel';
import { createMessage } from '@/features/conversations/services/conversationRepository';
import { describe, expect, it } from 'vitest';

describe('desk model', () => {
  it('treats missing storage as an empty desk', () => {
    expect(normalizeDesk(undefined)).toEqual(emptyDesk());
    expect(isDeskEmpty(emptyDesk())).toBe(true);
  });

  it('coerces questions from arrays or newline text', () => {
    expect(
      normalizeDesk({
        brief: ' Goal ',
        draft: 'Draft',
        questions: ['  keep  ', '', '- drop bullets', 4],
      }).questions,
    ).toEqual(['  keep  ', '', 'drop bullets']);
    expect(parseDistillPayload({ questions: 'TTL?\nNeed failover?' }).questions).toEqual([
      'TTL?',
      'Need failover?',
    ]);
  });

  it('exports markdown and a safe filename', () => {
    const markdown = deskToMarkdown('Session store', {
      brief: 'Pick Redis or Postgres.',
      draft: 'Use Postgres at 50k users.',
      questions: ['Need TTL?'],
      updatedAt: 1,
      distilledAt: 1,
    });
    expect(markdown).toContain('# Session store');
    expect(markdown).toContain('Use Postgres at 50k users.');
    expect(markdown).toContain('- Need TTL?');
    expect(deskFilename('Session store!!')).toBe('lumen-desk-session-store.md');
  });

  it('allows distill after a real user turn', () => {
    expect(canDistillMessages([])).toBe(false);
    expect(
      canDistillMessages([
        createMessage({ role: 'user', content: '   ', status: 'complete' }),
      ]),
    ).toBe(false);
    expect(
      canDistillMessages([
        createMessage({ role: 'user', content: 'Choose a session store', status: 'complete' }),
      ]),
    ).toBe(true);
  });
});
