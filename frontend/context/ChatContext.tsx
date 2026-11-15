"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
  useEffect,
  useRef,
} from "react";

import { chatApi } from "@/lib/api";
import type { ChatUser } from "@/lib/user.api";
import toast from "react-hot-toast";
import { SocketData } from "./SocketContext";
import { useAuth } from "./AuthContext";

export interface ChatMessage {
  _id: string;
  chatId: string;
  senderId: string;
  text?: string;
  image?: {
    url: string;
    publicId: string;
  } | null;
  messageType: "text" | "image";
  seen: boolean;
  seenAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Chat {
  _id: string;
  users: string[];
  otherUser: ChatUser;
  latestMessage: {
    sender: string;
    text: string;
  } | null;
  unseenCount: number;
  updatedAt: string;
}

interface ChatContextType {
  selectedUser: ChatUser | null;
  chatId: string | null;
  chats: Chat[];
  messages: ChatMessage[];

  loadingChats: boolean;
  loadingChat: boolean;
  loadingMessages: boolean;
  sendingMessage: boolean;

  fetchAllChats: () => Promise<void>;
  setSelectedUser: (user: ChatUser | null) => Promise<void>;
  fetchMessages: () => Promise<void>;
  sendMessage: (text: string, image?: File | null) => Promise<boolean>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const { socket } = SocketData();
  const { user } = useAuth();
  const [selectedUser, setSelectedUserState] = useState<ChatUser | null>(null);

  const [chatId, setChatId] = useState<string | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [loadingChats, setLoadingChats] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const messageSound = useRef<HTMLAudioElement | null>(null);
  const chatsRef = useRef<Chat[]>([]);

  useEffect(() => {
    chatsRef.current = chats;
  }, [chats]);

  useEffect(() => {
    messageSound.current = new Audio("/sounds/message_sound.mp3");
  }, []);

  const fetchAllChats = useCallback(async () => {
    setLoadingChats(true);

    try {
      const { data } = await chatApi.get("/all-chats");

      setChats(data?.chats ?? []);
    } catch (error: any) {
      console.error("Failed to fetch chats:", error);
      toast.error(error?.response?.data?.message || "Failed to fetch chats");
    } finally {
      setLoadingChats(false);
    }
  }, []);

  const setSelectedUser = useCallback(async (user: ChatUser | null) => {
    setSelectedUserState(user);
    setChatId(null);
    setMessages([]);

    if (!user) return;

    setLoadingChat(true);

    try {
      const { data } = await chatApi.post("/create-new-chat", {
        otherUserId: user?._id,
      });

      setChatId(data?.chatId);
    } catch (error: any) {
      const response = error?.response?.data;

      if (response?.chatId) {
        setChatId(response?.chatId);
      } else {
        console.error("Failed to open chat:", error);
        toast.error(response?.message || "Failed to open chat");
      }
    } finally {
      setLoadingChat(false);
    }
  }, []);

  const fetchMessages = useCallback(async () => {
    if (!chatId) return;

    const currentChat = chatsRef.current.find(
      (chat) => String(chat._id) === String(chatId),
    );

    const hasUnreadMessages = (currentChat?.unseenCount ?? 0) > 0;

    setLoadingMessages(true);

    try {
      const { data } = await chatApi.get(`/messages/${chatId}`);

      setMessages(data?.messages ?? []);

      // if (hasUnreadMessages) {
      //   messageSound.current?.play().catch((error) => {
      //     console.log("Message sound playback failed:", error);
      //   });
      // }

      setChats((previous) =>
        previous.map((chat) =>
          String(chat._id) === String(chatId)
            ? { ...chat, unseenCount: 0 }
            : chat,
        ),
      );
    } catch (error: any) {
      console.error("Failed to fetch messages:", error);
      toast.error(error?.response?.data?.message || "Failed to fetch messages");
    } finally {
      setLoadingMessages(false);
    }
  }, [chatId]);

  const sendMessage = useCallback(
    async (text: string, image?: File | null): Promise<boolean> => {
      if (!chatId || sendingMessage) return false;

      const trimmedText = text.trim();

      if (!trimmedText && !image) return false;

      setSendingMessage(true);

      try {
        const formData = new FormData();

        formData.append("chatId", chatId);
        formData.append("text", trimmedText);

        if (image) {
          formData.append("image", image);
        }

        const { data } = await chatApi.post("/messages", formData);

        const savedMessage = data?.data as ChatMessage;

        setMessages((previous) => [...previous, savedMessage]);

        setChats((previous) =>
          previous.map((chat) =>
            String(chat?._id) === String(chatId)
              ? {
                  ...chat,
                  latestMessage: {
                    sender: savedMessage?.senderId,
                    text: savedMessage?.text || "📷 Sent an image",
                  },
                  updatedAt: savedMessage?.createdAt,
                }
              : chat,
          ),
        );

        return true;
      } catch (error: any) {
        console.error("Failed to send message:", error);

        toast.error(error?.response?.data?.message || "Failed to send message");

        return false;
      } finally {
        setSendingMessage(false);
      }
    },
    [chatId, sendingMessage],
  );

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message: ChatMessage) => {
      const isCurrentChat = String(message.chatId) === String(chatId);

      setChats((previous) =>
        previous.map((chat) =>
          String(chat._id) === String(message.chatId)
            ? {
                ...chat,
                latestMessage: {
                  sender: message.senderId,
                  text: message.text || "📷 Sent an image",
                },
                updatedAt: message.createdAt,
                unseenCount: isCurrentChat
                  ? chat.unseenCount
                  : (chat.unseenCount ?? 0) + 1,
              }
            : chat,
        ),
      );

      if (isCurrentChat) {
        setMessages((previous) =>
          previous.some((item) => item._id === message._id)
            ? previous
            : [...previous, message],
        );
      }

      messageSound.current?.play().catch(console.error);
    };

    socket.on("newMessage", handleNewMessage);

    return () => {
      socket.off("newMessage", handleNewMessage);
    };
  }, [socket, chatId]);

  useEffect(() => {
    if (!socket) return;

    const handleMessageSeen = (data: {
      chatId: string;
      messageId?: string;
      messageIds?: string[];
      seenAt: string;
    }) => {
      const ids =
        data?.messageIds ?? (data?.messageId ? [data?.messageId] : []);

      setMessages((prev) =>
        prev.map((msg) =>
          msg?._id && ids.includes(msg?._id)
            ? { ...msg, seen: true, seenAt: data?.seenAt }
            : msg,
        ),
      );
    };

    socket.on("messageSeen", handleMessageSeen);

    return () => {
      socket.off("messageSeen", handleMessageSeen);
    };
  }, [socket]);

  return (
    <ChatContext.Provider
      value={{
        selectedUser,
        chatId,
        chats,
        messages,
        loadingChats,
        loadingChat,
        loadingMessages,
        sendingMessage,
        fetchAllChats,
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
