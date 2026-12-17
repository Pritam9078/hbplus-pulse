import { create } from 'zustand';

interface UiState {
  sidebarCollapsed: boolean;
  globalSearch: string;
  unreadNotifications: number;
  toggleSidebar: () => void;
  setGlobalSearch: (q: string) => void;
  setUnreadNotifications: (count: number) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  globalSearch: '',
  unreadNotifications: 0,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setGlobalSearch: (globalSearch) => set({ globalSearch }),
  setUnreadNotifications: (unreadNotifications) => set({ unreadNotifications }),
}));
