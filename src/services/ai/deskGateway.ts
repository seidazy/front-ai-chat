import { parseDistillPayload } from '@/features/desk/deskModel';
import type { ChatTurn } from '@/services/ai/types';
import type { Desk, ResponseStyle } from '@/types/domain';

export interface DistillDeskInput {
  messages: ChatTurn[];
  desk: Pick<Desk, 'brief' | 'draft' | 'questions'>;
  temperature: number;
  responseStyle: ResponseStyle;
}

export async function distillDesk(
  input: DistillDeskInput,
  signal?: AbortSignal,
): Promise<Pick<Desk, 'brief' | 'draft' | 'questions'>> {
  let response: Response;
  try {
    response = await fetch('/api/desk/distill', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        messages: input.messages,
        desk: input.desk,
        temperature: input.temperature,
        responseStyle: input.responseStyle,
      }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(
      error instanceof Error ? error.message : 'Could not reach the desk distill gateway.',
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The desk distill gateway returned an invalid response.');
  }

  if (!response.ok) {
    const message =
      payload &&
      typeof payload === 'object' &&
      'error' in payload &&
      typeof payload.error === 'string'
        ? payload.error
        : `Desk distill failed (HTTP ${response.status}).`;
    throw new Error(message);
  }

  return parseDistillPayload(payload);
}
