import type { AIMessageInput, AIProvider, AIStreamEvent } from '@/services/ai/types';

async function* parseSseStream(
  body: ReadableStream<Uint8Array>,
  signal?: AbortSignal,
): AsyncIterable<AIStreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const onAbort = () => {
    void reader.cancel();
  };
  signal?.addEventListener('abort', onAbort, { once: true });

  const emit = (block: string): AIStreamEvent | null => {
    const dataLine = block
      .split('\n')
      .find((line) => line.startsWith('data: ') || line.startsWith('data:'));
    if (!dataLine) return null;
    const raw = dataLine.replace(/^data:\s?/, '').trim();
    if (!raw) return null;
    return JSON.parse(raw) as AIStreamEvent;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';

      for (const block of blocks) {
        try {
          const event = emit(block);
          if (event) yield event;
        } catch {
          yield { type: 'error', message: 'Received a malformed AI stream event.' };
          return;
        }
      }
    }

    if (buffer.trim()) {
      try {
        const event = emit(buffer);
        if (event) yield event;
      } catch {
        yield { type: 'error', message: 'Received a malformed AI stream event.' };
      }
    }
  } finally {
    signal?.removeEventListener('abort', onAbort);
  }
}

export const geminiGatewayProvider: AIProvider = {
  id: 'gemini-gateway',
  async *sendMessage(
    input: AIMessageInput,
    signal?: AbortSignal,
  ): AsyncIterable<AIStreamEvent> {
    let response: Response;
    try {
      response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          messages: input.messages,
          temperature: input.temperature,
          responseStyle: input.responseStyle,
          attachments: input.attachments,
          desk: input.desk,
        }),
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      yield {
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Could not reach the local Gemini gateway.',
      };
      return;
    }

    if (!response.body) {
      yield { type: 'error', message: 'The Gemini gateway returned an empty body.' };
      return;
    }

    yield* parseSseStream(response.body, signal);
  },
};
