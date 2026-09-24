import '@testing-library/jest-dom/vitest';
import { useStreamingStore } from '@/features/chat/store/streamingStore';
import { useToastStore } from '@/features/chat/store/toastStore';
import { useUiStore } from '@/features/chat/store/uiStore';
import { useLabSessionStore } from '@/features/lab/store/labSessionStore';
import { useIntegrationsStore } from '@/features/lab/store/integrationsStore';
import { DEFAULT_INTEGRATIONS } from '@/features/lab/types';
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
  useLabSessionStore.getState().reset();
  useIntegrationsStore.setState({ ...DEFAULT_INTEGRATIONS, hydrated: false });
  useToastStore.setState({ toasts: [] });
  vi.restoreAllMocks();
});
