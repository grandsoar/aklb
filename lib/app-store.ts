"use client"

import { create } from "zustand"

import type { User } from "@/lib/types"

type ChatMode = "free" | "rag"

type AppState = {
  user: User | null
  activeKbId: string | null
  chatMode: ChatMode
  setUser: (user: User | null) => void
  setActiveKbId: (kbId: string | null) => void
  setChatMode: (mode: ChatMode) => void
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  activeKbId: null,
  chatMode: "rag",
  setUser: (user) => set({ user }),
  setActiveKbId: (activeKbId) => set({ activeKbId }),
  setChatMode: (chatMode) => set({ chatMode }),
}))
