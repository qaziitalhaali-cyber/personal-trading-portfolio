"use client";

import { create } from "zustand";

interface UIState {
  sidebarCollapsed: boolean;
  selectedTradeIds: string[];
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleTradeSelection: (tradeId: string) => void;
  selectAllTrades: (tradeIds: string[]) => void;
  clearTradeSelection: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  selectedTradeIds: [],
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  toggleTradeSelection: (tradeId) =>
    set((s) => ({
      selectedTradeIds: s.selectedTradeIds.includes(tradeId)
        ? s.selectedTradeIds.filter((id) => id !== tradeId)
        : [...s.selectedTradeIds, tradeId],
    })),
  selectAllTrades: (tradeIds) => set({ selectedTradeIds: tradeIds }),
  clearTradeSelection: () => set({ selectedTradeIds: [] }),
}));
