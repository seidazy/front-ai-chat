import { create } from 'zustand';

interface UiState {
  mobileNavOpen: boolean;
  sidebarCollapsed: boolean;
  searchQuery: string;
  searchFocusToken: number;
  setMobileNavOpen: (open: boolean) => void;
  toggleCollapsed: () => void;
  setSearchQuery: (query: string) => void;
  focusConversationSearch: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  mobileNavOpen: false,
  sidebarCollapsed: false,
  searchQuery: '',
  searchFocusToken: 0,
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
  toggleCollapsed: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  focusConversationSearch: () =>
    set((state) => ({
      mobileNavOpen: true,
      searchFocusToken: state.searchFocusToken + 1,
    })),
}));
