import { ConversationList } from '@/features/conversations/components/ConversationList';
import { conversationRepository } from '@/features/conversations/services/conversationRepository';
import { emptyDesk } from '@/features/desk/deskModel';
import { useUiStore } from '@/features/chat/store/uiStore';
import { renderWithProviders } from '@/test/utils';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

describe('ConversationList', () => {
  it('groups conversations and filters by search', async () => {
    await conversationRepository.save({
      id: 'convo_a',
      title: 'Explain React Server Components',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      modelId: 'claude',
      messages: [],
      desk: emptyDesk(),
    });
    await conversationRepository.save({
      id: 'convo_b',
      title: 'PostgreSQL optimization',
      createdAt: Date.now() - 1000,
      updatedAt: Date.now() - 1000,
      modelId: 'gpt',
      messages: [],
      desk: emptyDesk(),
    });

    renderWithProviders(<ConversationList />);

    expect(
      await screen.findByText('Explain React Server Components'),
    ).toBeInTheDocument();
    expect(screen.getByText('PostgreSQL optimization')).toBeInTheDocument();
    expect(screen.getByText('Today')).toBeInTheDocument();

    useUiStore.getState().setSearchQuery('postgres');
    await waitFor(() => {
      expect(
        screen.queryByText('Explain React Server Components'),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText('PostgreSQL optimization')).toBeInTheDocument();
  });

  it('deletes a conversation', async () => {
    const user = userEvent.setup();
    await conversationRepository.save({
      id: 'convo_delete',
      title: 'Disposable thread',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      modelId: 'local',
      messages: [],
      desk: emptyDesk(),
    });

    renderWithProviders(<ConversationList />);
    expect(await screen.findByText('Disposable thread')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Actions for Disposable thread' }),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(async () => {
      expect(await conversationRepository.get('convo_delete')).toBeNull();
    });
  });
});
