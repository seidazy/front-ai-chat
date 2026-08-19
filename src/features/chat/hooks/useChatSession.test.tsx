import { ChatPage } from '@/features/chat/components/ChatPage';
import { setAIProvider } from '@/services/ai/providerRegistry';
import type { AIProvider } from '@/services/ai/types';
import { renderWithProviders } from '@/test/utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

function renderChat() {
  return renderWithProviders(
    <Routes>
      <Route path="/chat" element={<ChatPage />} />
      <Route path="/chat/:conversationId" element={<ChatPage />} />
    </Routes>,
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
});
