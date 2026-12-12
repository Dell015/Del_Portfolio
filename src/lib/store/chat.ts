"use client";

import { create } from "zustand";

/**
 * Open/closed state of the chat ("Randel's AI"), shared by its two buttons: the
 * `$ ask randel_` link in the top bar (Nav, desktop) and the pill on phones (AskRandel).
 * `available` turns true once the chat is mounted, so the top-bar button never shows
 * for a chat that's switched off.
 */
interface ChatState {
  available: boolean;
  open: boolean;
  setAvailable: (available: boolean) => void;
  setOpen: (open: boolean) => void;
  toggle: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  available: false,
  open: false,
  setAvailable: (available) => set({ available }),
  setOpen: (open) => set({ open }),
  toggle: () => set((s) => ({ open: !s.open })),
}));
