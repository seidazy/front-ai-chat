import { create } from 'zustand';

interface UiState {
  mobileNavOpen: boolean;
  sidebarCollapsed: boolean;
  searchQuery: string;
  searchFocusToken: number;
  deskOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  toggleCollapsed: () => void;
  setSearchQuery: (query: string) => void;
  focusConversationSearch: () => void;
  setDeskOpen: (open: boolean) => void;
  toggleDesk: () => void;
}

function initialDeskOpen() {
  if (typeof window === 'undefined') return true;
  return window.matchMedia('(min-width: 768px)').matches;
}

export const useUiStore = create<UiState>((set) => ({
  mobileNavOpen: false,
  sidebarCollapsed: false,
  searchQuery: '',
  searchFocusToken: 0,
  deskOpen: initialDeskOpen(),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
  toggleCollapsed: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  focusConversationSearch: () =>
    set((state) => ({
      mobileNavOpen: true,
      searchFocusToken: state.searchFocusToken + 1,
    })),
  setDeskOpen: (deskOpen) => set({ deskOpen }),
  toggleDesk: () => set((state) => ({ deskOpen: !state.deskOpen })),
}));
