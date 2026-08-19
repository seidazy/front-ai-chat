import { buildMockResponse } from '@/services/ai/mockResponses';
import type { AIMessageInput, AIProvider, AIStreamEvent } from '@/services/ai/types';

const TEST_MODE = import.meta.env.MODE === 'test';

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timeout = window.setTimeout(resolve, ms);
    const onAbort = () => {
      window.clearTimeout(timeout);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function tokenize(text: string) {
  return text.split(/(\s+)/).filter((part) => part.length > 0);
}

function lastUserPrompt(input: AIMessageInput) {
  const lastUser = [...input.messages]
    .reverse()
    .find((message) => message.role === 'user');
  return lastUser?.content ?? '';
}

export function createMockProvider(options?: {
  chunkDelayMs?: number;
  thinkingMs?: number;
}): AIProvider {
  const chunkDelayMs = options?.chunkDelayMs ?? (TEST_MODE ? 0 : 18);
  const thinkingMs = options?.thinkingMs ?? (TEST_MODE ? 0 : 420);

  return {
    id: 'mock',
    async *sendMessage(
      input: AIMessageInput,
      signal?: AbortSignal,
    ): AsyncIterable<AIStreamEvent> {
      const prompt = lastUserPrompt(input);

      if (/^\s*\/error\s*$/i.test(prompt) || /simulate error/i.test(prompt)) {
        await wait(thinkingMs, signal);
        yield {
          type: 'error',
          message: 'The model could not complete this request. Try again in a moment.',
        };
        return;
      }

      const thinking = thinkingMs + (TEST_MODE ? 0 : Math.round(input.temperature * 80));
      await wait(thinking, signal);

      const content = buildMockResponse({
        prompt,
        modelId: input.modelId,
        responseStyle: input.responseStyle,
        attachmentNames:
          input.attachments
            ?.filter((attachment) => attachment.status === 'ready')
            .map((attachment) => attachment.name) ?? [],
      });

      if (!content.trim()) {
        yield { type: 'error', message: 'The model returned an empty response.' };
        return;
      }

      const shouldStream = chunkDelayMs > 0;
      if (!shouldStream) {
        yield { type: 'delta', content };
        yield { type: 'done' };
        return;
      }

      for (const token of tokenize(content)) {
        if (signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        yield { type: 'delta', content: token };
        await wait(chunkDelayMs, signal);
      }

      yield { type: 'done' };
    },
  };
}

export const mockProvider = createMockProvider();
