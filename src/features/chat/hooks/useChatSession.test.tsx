import { ChatPage } from '@/features/chat/components/ChatPage';
import {
  conversationRepository,
  createConversation,
  createMessage,
} from '@/features/conversations/services/conversationRepository';
import { setAIProvider } from '@/services/ai/providerRegistry';
import type { AIMessageInput, AIProvider } from '@/services/ai/types';
import { renderWithProviders } from '@/test/utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

function renderChat(route = '/chat') {
  return renderWithProviders(
    <Routes>
      <Route path="/chat" element={<ChatPage />} />
      <Route path="/chat/:conversationId" element={<ChatPage />} />
    </Routes>,
    { route },
  );
}

function scriptedProvider(
  script: Array<{ type: 'delta' | 'error' | 'wait'; value?: string }>,
): AIProvider {
  return {
    id: 'scripted',
    async *sendMessage(_input, signal) {
      for (const step of script) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        if (step.type === 'wait') {
          await new Promise((resolve, reject) => {
            const timeout = window.setTimeout(resolve, 80);
            signal?.addEventListener(
              'abort',
              () => {
                window.clearTimeout(timeout);
                reject(new DOMException('Aborted', 'AbortError'));
              },
              { once: true },
            );
          });
        }
        if (step.type === 'delta') yield { type: 'delta', content: step.value ?? '' };
        if (step.type === 'error')
          yield { type: 'error', message: step.value ?? 'failed' };
      }
      yield { type: 'done' };
    },
  };
}

describe('chat session', () => {
  it('sends a message and streams the assistant reply', async () => {
    const user = userEvent.setup();
    setAIProvider(
      scriptedProvider([
        { type: 'delta', value: 'React Server Components ' },
        { type: 'delta', value: 'split work by environment.' },
      ]),
    );
    renderChat();

    await user.type(screen.getByLabelText('Message'), 'Explain React Server Components');
    await user.click(screen.getByRole('button', { name: 'Send message' }));

    expect(await screen.findByText(/split work by environment/)).toBeInTheDocument();
  });

  it('cancels an in-flight generation', async () => {
    const user = userEvent.setup();
    setAIProvider(
      scriptedProvider([
        { type: 'wait' },
        { type: 'delta', value: 'This should not appear if we cancel quickly.' },
      ]),
    );
    renderChat();
    await user.type(screen.getByLabelText('Message'), 'Take your time');
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    await user.click(await screen.findByRole('button', { name: 'Stop generating' }));
    expect(await screen.findByText('Generation stopped.')).toBeInTheDocument();
  });

  it('retries a failed response', async () => {
    const user = userEvent.setup();
    let calls = 0;
    setAIProvider({
      id: 'flaky',
      async *sendMessage() {
        calls += 1;
        if (calls === 1) {
          yield { type: 'error', message: 'Upstream timeout' };
          return;
        }
        yield { type: 'delta', content: 'Recovered cleanly.' };
        yield { type: 'done' };
      },
    });
    renderChat();
    await user.type(screen.getByLabelText('Message'), 'Please help');
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Recovered cleanly.')).toBeInTheDocument();
  });

  it('includes the desk in the next chat request', async () => {
    const user = userEvent.setup();
    let captured: AIMessageInput | undefined;
    setAIProvider({
      id: 'capture',
      async *sendMessage(input) {
        captured = input;
        yield { type: 'delta', content: 'Noted.' };
        yield { type: 'done' };
      },
    });
    const conversation = createConversation({
      modelId: 'gemini',
      title: 'Session store',
      messages: [
        createMessage({
          role: 'user',
          content: 'Help me choose a session store',
          status: 'complete',
        }),
        createMessage({
          role: 'assistant',
          content: 'Redis or Postgres.',
          status: 'complete',
        }),
      ],
    });
    conversation.desk = {
      brief: 'Choose a session store',
      draft: 'Leaning Redis',
      questions: ['What is the scale?'],
      updatedAt: Date.now(),
      distilledAt: Date.now(),
    };
    await conversationRepository.save(conversation);
    renderChat(`/chat/${conversation.id}`);

    expect(await screen.findByText('Redis or Postgres.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Message'), 'We are at 50k users');
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(await screen.findByText('Noted.')).toBeInTheDocument();
    expect(captured?.desk?.brief).toContain('session store');
    expect(captured?.desk?.draft).toContain('Redis');
  });

  it('distills the thread onto the desk', async () => {
    const user = userEvent.setup();
    setAIProvider(scriptedProvider([{ type: 'delta', value: 'ok' }]));
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo) => {
        expect(String(input)).toContain('/api/desk/distill');
        return new Response(
          JSON.stringify({
            brief: 'Pick Postgres at this scale.',
            draft: 'Use Postgres for sessions.',
            questions: ['Need TTL?'],
          }),
          { headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );
    const conversation = createConversation({
      modelId: 'gemini',
      title: 'Session store',
      messages: [
        createMessage({
          role: 'user',
          content: 'Help me choose a session store',
          status: 'complete',
        }),
        createMessage({
          role: 'assistant',
          content: 'Redis or Postgres.',
          status: 'complete',
        }),
      ],
    });
    await conversationRepository.save(conversation);
    renderChat(`/chat/${conversation.id}`);

    expect(await screen.findByText('Redis or Postgres.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Distill' }));
    expect(
      await screen.findByDisplayValue('Pick Postgres at this scale.'),
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue('Use Postgres for sessions.')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
});
