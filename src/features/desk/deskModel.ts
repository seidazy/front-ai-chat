import type { Desk, Message } from '@/types/domain';

export function emptyDesk(): Desk {
  return {
    brief: '',
    draft: '',
    questions: [],
    updatedAt: null,
    distilledAt: null,
  };
}

export function coerceQuestions(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.replace(/^[-*]\s+/, '').trim())
      .filter(Boolean)
      .slice(0, 8);
  }
  if (typeof value === 'string') {
    return coerceQuestions(value.split('\n'));
  }
  return [];
}

export function normalizeDesk(value: unknown): Desk {
  if (!value || typeof value !== 'object') return emptyDesk();
  const desk = value as Partial<Desk>;
  const questions = Array.isArray(desk.questions)
    ? desk.questions
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.replace(/^[-*]\s+/, ''))
        .slice(0, 8)
    : [];
  return {
    brief: typeof desk.brief === 'string' ? desk.brief : '',
    draft: typeof desk.draft === 'string' ? desk.draft : '',
    questions,
    updatedAt: typeof desk.updatedAt === 'number' ? desk.updatedAt : null,
    distilledAt: typeof desk.distilledAt === 'number' ? desk.distilledAt : null,
  };
}

export function isDeskEmpty(desk: Desk) {
  return (
    !desk.brief.trim() &&
    !desk.draft.trim() &&
    desk.questions.every((item) => !item.trim())
  );
}

export function canDistillMessages(messages: Message[]) {
  return messages.some(
    (message) =>
      message.role === 'user' && message.status !== 'error' && Boolean(message.content.trim()),
  );
}

export function deskContextPayload(desk: Desk) {
  if (isDeskEmpty(desk)) return undefined;
  return {
    brief: desk.brief,
    draft: desk.draft,
    questions: desk.questions.map((item) => item.trim()).filter(Boolean),
  };
}

export function parseDistillPayload(value: unknown): {
  brief: string;
  draft: string;
  questions: string[];
} {
  if (!value || typeof value !== 'object') {
    throw new Error('The desk could not be distilled.');
  }
  const payload = value as {
    error?: unknown;
    brief?: unknown;
    draft?: unknown;
    questions?: unknown;
  };
  if (typeof payload.error === 'string' && payload.error.trim()) {
    throw new Error(payload.error);
  }
  return {
    brief: typeof payload.brief === 'string' ? payload.brief.trim() : '',
    draft: typeof payload.draft === 'string' ? payload.draft.trim() : '',
    questions: coerceQuestions(payload.questions),
  };
}

export function deskToMarkdown(title: string, desk: Desk) {
  const questions = desk.questions.filter((item) => item.trim());
  return [
    `# ${title.trim() || 'Desk'}`,
    '',
    '## Brief',
    desk.brief.trim() || '_Empty._',
    '',
    '## Draft',
    desk.draft.trim() || '_Empty._',
    '',
    '## Open questions',
    questions.length > 0 ? questions.map((item) => `- ${item}`).join('\n') : '_None._',
    '',
  ].join('\n');
}

export function deskFilename(title: string) {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `lumen-desk-${slug || 'notes'}.md`;
}
