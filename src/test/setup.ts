import '@testing-library/jest-dom/vitest';
import { useStreamingStore } from '@/features/chat/store/streamingStore';
import { useToastStore } from '@/features/chat/store/toastStore';
import { useUiStore } from '@/features/chat/store/uiStore';
import { resetAIProvider } from '@/services/ai/providerRegistry';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  resetAIProvider();
  localStorage.clear();
  useUiStore.setState({
    mobileNavOpen: false,
    sidebarCollapsed: false,
    searchQuery: '',
    searchFocusToken: 0,
    deskOpen: false,
  });
  useStreamingStore.getState().reset();
  useToastStore.setState({ toasts: [] });
  vi.restoreAllMocks();
});
