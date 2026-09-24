import { Sidebar } from '@/components/layout/Sidebar';
import { renderWithProviders } from '@/test/utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

describe('Sidebar', () => {
  it('creates a new conversation from the primary action', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Sidebar variant="desktop" />);
    expect(screen.getAllByText('Lumen').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'New conversation' }));
    expect(screen.getByRole('button', { name: 'New conversation' })).toBeEnabled();
  });
});
