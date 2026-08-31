import { DeskPanel } from '@/features/desk/components/DeskPanel';
import { emptyDesk } from '@/features/desk/deskModel';
import { useToastStore } from '@/features/chat/store/toastStore';
import { renderWithProviders } from '@/test/utils';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

describe('DeskPanel', () => {
  it('edits the brief and exports markdown', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:desk');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);

    renderWithProviders(
      <DeskPanel
        title="Session store"
        desk={{
          ...emptyDesk(),
          brief: '',
          draft: 'Use Postgres.',
          questions: ['Need TTL?'],
        }}
        editable
        isDistilling={false}
        onChange={onChange}
        onClose={() => undefined}
      />,
    );

    expect(screen.getByText('The Desk')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Brief'), 'Pick a store');
    expect(onChange).toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Export' }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalled();
    });
    expect(String(writeText.mock.calls[0]?.[0])).toContain('# Session store');
    expect(useToastStore.getState().toasts.at(-1)?.title).toBe('Desk copied as Markdown');
  });

  it('shows a desk example when the pane is empty', () => {
    renderWithProviders(
      <DeskPanel
        title="New conversation"
        desk={emptyDesk()}
        editable
        isDistilling={false}
        onChange={() => undefined}
        onClose={() => undefined}
      />,
    );

    expect(screen.getByText('Example')).toBeInTheDocument();
    expect(screen.getByText(/Session store decision/)).toBeInTheDocument();
    expect(screen.getByText(/Choose a session store/)).toBeInTheDocument();
  });
});
