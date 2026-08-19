import { Composer } from '@/features/chat/components/Composer';
import type { Attachment } from '@/types/domain';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

function Host({
  onSend,
  onStop,
  isGenerating = false,
}: {
  onSend: (content: string, attachments: Attachment[]) => void;
  onStop?: () => void;
  isGenerating?: boolean;
}) {
  const [value, setValue] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  return (
    <Composer
      value={value}
      attachments={attachments}
      onValueChange={setValue}
      onAttachmentsChange={setAttachments}
      onSend={onSend}
      onStop={onStop ?? (() => undefined)}
      isGenerating={isGenerating}
    />
  );
}

describe('Composer', () => {
  it('disables send when the message is empty', () => {
    render(<Host onSend={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDisabled();
  });

  it('sends on Enter and keeps Shift+Enter as a newline', async () => {
    const user = userEvent.setup();
    const onSend = vi.fn();
    render(<Host onSend={onSend} />);
    const input = screen.getByLabelText('Message');

    await user.type(input, 'Hello{Enter}');
    expect(onSend).toHaveBeenCalledWith('Hello', []);

    await user.type(input, 'Line{Shift>}{Enter}{/Shift}two');
    expect(input).toHaveValue('Line\ntwo');
  });

  it('shows a stop control while generating', async () => {
    const user = userEvent.setup();
    const onStop = vi.fn();
    render(<Host onSend={vi.fn()} onStop={onStop} isGenerating />);
    await user.click(screen.getByRole('button', { name: 'Stop generating' }));
    expect(onStop).toHaveBeenCalled();
  });
});
