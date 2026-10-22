"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { ChatUser } from "@/lib/user.api";

interface ChatContextType {
  selectedUser: ChatUser | null;
  setSelectedUser: (user: ChatUser | null) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [selectedUser, setSelectedUser] = useState<ChatUser | null>(null);

  return (
    <ChatContext.Provider value={{ selectedUser, setSelectedUser }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);

  if (!context) {
    throw new Error("useChat must be used inside ChatProvider");
  }

  return context;
}
