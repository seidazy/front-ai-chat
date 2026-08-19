import { MessageItem } from '@/features/chat/components/MessageItem';
import { createMessage } from '@/features/conversations/services/conversationRepository';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

describe('MessageItem', () => {
  it('renders markdown for assistant messages', () => {
    const message = createMessage({
      role: 'assistant',
      status: 'complete',
      content: 'Use `DeepPartial` for patches.',
    });
    render(<MessageItem message={message} />);
    expect(screen.getByText('DeepPartial')).toBeInTheDocument();
  });

  it('copies message content', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const message = createMessage({
      role: 'user',
      status: 'complete',
      content: 'Please review this API.',
    });
    render(<MessageItem message={message} />);
    await user.click(screen.getByRole('button', { name: 'Copy message' }));
    expect(writeText).toHaveBeenCalledWith('Please review this API.');
  });
});
