import { AppearanceSettings } from '@/features/settings/components/AppearanceSettings';
import { useSettingsStore } from '@/features/settings/store/settingsStore';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

describe('theme switching', () => {
  it('applies dark mode to the document', async () => {
    const user = userEvent.setup();
    useSettingsStore.setState({ theme: 'light', density: 'comfortable' });
    render(<AppearanceSettings />);
    await user.click(screen.getByRole('button', { name: 'Dark' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(useSettingsStore.getState().theme).toBe('dark');
  });
});
