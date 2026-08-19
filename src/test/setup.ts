import '@testing-library/jest-dom/vitest';
import { useStreamingStore } from '@/features/chat/store/streamingStore';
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
  });
  useStreamingStore.getState().reset();
  vi.restoreAllMocks();
});
