import { ModelSelector } from '@/features/chat/components/ModelSelector';
import type { ModelId } from '@/types/domain';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

function Host() {
  const [value, setValue] = useState<ModelId>('gemini');
  return (
    <div>
      <ModelSelector value={value} onChange={setValue} />
      <p>Current {value}</p>
    </div>
  );
}

describe('ModelSelector', () => {
  it('keeps Gemini live and marks other models as coming later', async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole('button', { name: /Model/ }));
    expect(screen.getByRole('option', { name: /Gemini/ })).toBeEnabled();
    expect(screen.getByRole('option', { name: /Claude/ })).toBeDisabled();
    expect(screen.getByText('Current gemini')).toBeInTheDocument();
  });
});
