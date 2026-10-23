"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";

import { chatApi } from "@/lib/api";
import type { ChatUser } from "@/lib/user.api";
import toast from "react-hot-toast";

export interface ChatMessage {
  _id: string;
  chatId: string;
  senderId: string;
  text: string;
  createdAt: string;
  updatedAt: string;
}

interface ChatContextType {
  selectedUser: ChatUser | null;
  chatId: string | null;
  messages: ChatMessage[];
  loadingChat: boolean;
  loadingMessages: boolean;
  sendingMessage: boolean;
  setSelectedUser: (user: ChatUser | null) => Promise<void>;
  fetchMessages: () => Promise<void>;
  sendMessage: (text: string) => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [selectedUser, setSelectedUserState] = useState<ChatUser | null>(null);
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [loadingChat, setLoadingChat] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);

  const setSelectedUser = useCallback(async (user: ChatUser | null) => {
    setSelectedUserState(user);
    setChatId(null);
    setMessages([]);

    if (!user) return;

    setLoadingChat(true);

    try {
      const { data } = await chatApi.post("/create-new-chat", {
        otherUserId: user._id,
      });

      setChatId(data.chatId);
      toast.success(data.message || "Chat ready");
    } catch (error: unknown) {
      const response =
        typeof error === "object" && error !== null && "response" in error
          ? (
              error as {
                response?: {
                  data?: { chatId?: string; message?: string };
                };
              }
            ).response
          : undefined;

      if (response?.data?.chatId) {
        setChatId(response.data.chatId);
        return;
      }

      toast.error(response?.data?.message || "Failed to open chat");
      console.error("Failed to create chat:", error);
    } finally {
      setLoadingChat(false);
    }
  }, []);

  const fetchMessages = useCallback(async () => {
    if (!chatId) return;

    setLoadingMessages(true);

    try {
      const { data } = await chatApi.get(`/messages/${chatId}`);
      setMessages(data.messages ?? []);
    } catch (error) {
      toast.error("Failed to fetch messages");
      console.error("Failed to fetch messages:", error);
    } finally {
      setLoadingMessages(false);
    }
  }, [chatId]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmedText = text.trim();

      if (!chatId || !trimmedText || sendingMessage) return;

      setSendingMessage(true);

      try {
        const { data } = await chatApi.post("/messages", {
          chatId,
          text: trimmedText,
        });

        const savedMessage = data.data as ChatMessage;

        setMessages((prev) => [...prev, savedMessage]);
      } catch (error) {
        toast.error("Failed to send message");
        console.error("Failed to send message:", error);
      } finally {
        setSendingMessage(false);
      }
    },
    [chatId, sendingMessage],
  );

  return (
    <ChatContext.Provider
      value={{
        selectedUser,
        chatId,
        messages,
        loadingChat,
        loadingMessages,
        sendingMessage,
        setSelectedUser,
        fetchMessages,
        sendMessage,
      }}
    >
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
