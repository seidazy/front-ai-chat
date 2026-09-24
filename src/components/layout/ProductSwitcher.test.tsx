import { ProductSwitcher } from '@/components/layout/ProductSwitcher';
import { renderWithProviders } from '@/test/utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

describe('ProductSwitcher', () => {
  it('switches from Lumen to Lab', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ProductSwitcher />);
    expect(screen.getByRole('tab', { name: 'Lumen' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'Lab' }));
    expect(screen.getByRole('tab', { name: 'Lab' })).toHaveAttribute('aria-selected', 'true');
  });
});
