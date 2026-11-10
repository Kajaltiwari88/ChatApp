"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ChangeEvent,
  type UIEvent,
} from "react";

import { useChat } from "@/context/ChatContext";
import { useAuth } from "@/context/AuthContext";
import { LoaderCircle, ImagePlus, X } from "lucide-react";
import toast from "react-hot-toast";
import { SocketData } from "@/context/SocketContext";

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatSeenAt(date: string | null) {
  if (!date) return "";

  return new Date(date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export default function ChatPage() {
  const {
    selectedUser,
    chatId,
    messages,
    loadingChat,
    loadingMessages,
    sendingMessage,
    fetchMessages,
    sendMessage,
  } = useChat();

  const { user } = useAuth();
  const { onlineUsers, socket } = SocketData();

  const [message, setMessage] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesContainerRef = useRef<HTMLElement>(null);
  const isAtBottomRef = useRef(true);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (chatId) {
      void fetchMessages();
    }
  }, [chatId, fetchMessages]);

  function scrollToBottom(behavior: ScrollBehavior = "smooth") {
    const container = messagesContainerRef.current;

    if (!container) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior,
    });
  }

  useEffect(() => {
    isAtBottomRef.current = true;
  }, [chatId]);

  // Scroll after messages are loaded or updated
  useEffect(() => {
    if (!chatId || loadingChat || loadingMessages) return;

    if (isAtBottomRef.current) {
      const frame = requestAnimationFrame(() => {
        scrollToBottom("auto");
      });

      return () => cancelAnimationFrame(frame);
    }
  }, [messages, chatId, loadingChat, loadingMessages]);

  // Check whether the user is near the bottom
  function handleScroll(e: UIEvent<HTMLElement>) {
    const container = e.currentTarget;

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;

    isAtBottomRef.current = distanceFromBottom < 100;
  }

  // Scroll when an image finishes loading
  function handleImageLoad() {
    if (isAtBottomRef.current) {
      scrollToBottom("auto");
    }
  }

  useEffect(() => {
    if (!socket || !chatId || !selectedUser?._id) return;

    socket.emit("joinChat", chatId);

    setIsTyping(false);

    function handleUserTyping(data: { userId: string; chatId: string }) {
      if (
        String(data?.userId) === String(selectedUser?._id) &&
        String(data?.chatId) === String(chatId)
      ) {
        setIsTyping(true);
      }
    }

    function handleUserStopTyping(data: { userId: string; chatId: string }) {
      if (
        String(data?.userId) === String(selectedUser?._id) &&
        String(data?.chatId) === String(chatId)
      ) {
        setIsTyping(false);
      }
    }

    socket.on("userTyping", handleUserTyping);
    socket.on("userStopTyping", handleUserStopTyping);

    return () => {
      socket.off("userTyping", handleUserTyping);
      socket.off("userStopTyping", handleUserStopTyping);

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }

      socket.emit("stopTyping", {
        chatId,
        userId: user?.id,
      });

      socket.emit("leaveChat", chatId);
    };
  }, [socket, chatId, selectedUser?._id, user?.id]);

  function handleTyping(value: string) {
    setMessage(value);

    if (!socket || !chatId || !user?.id) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (!value.trim()) {
      socket.emit("stopTyping", {
        chatId,
        userId: user?.id,
      });

      return;
    }

    socket.emit("typing", {
      chatId,
      userId: user?.id,
    });

    // Stop typing after 1 second of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("stopTyping", {
        chatId,
        userId: user?.id,
      });

      typingTimeoutRef.current = null;
    }, 1000);
  }


  useEffect(() => {
    if (!selectedImage) {
      setImagePreview(null);
      return;
    }

    const previewUrl = URL.createObjectURL(selectedImage);

    setImagePreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImage]);

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5 MB");
      e.target.value = "";
      return;
    }

    setSelectedImage(file);
  }

  function removeImage() {
    setSelectedImage(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if ((!message.trim() && !selectedImage) || !chatId || sendingMessage) {
      return;
    }

    isAtBottomRef.current = true;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    socket?.emit("stopTyping", {
      chatId,
      userId: user?.id,
    });

    const success = await sendMessage(message, selectedImage);

    if (success) {
      setMessage("");
      removeImage();
    }
  }

  if (!selectedUser) {
    return (
      <div className="flex h-full min-h-dvh items-center justify-center bg-slate-50 p-6">
        <div className="max-w-sm text-center">
          <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-indigo-100 text-4xl">
            💬
          </div>

          <h1 className="text-2xl font-bold text-slate-800">
            Your conversations
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Select a person from the sidebar to start chatting. Your
            conversations will appear here.
          </p>
        </div>
      </div>
    );
  }

  const userName = selectedUser?.name || "User";
  const currentUserId = String(user?.id ?? "");
  const isOnline = onlineUsers.includes(String(selectedUser?._id));

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-white">
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
          {userName.charAt(0).toUpperCase()}

          {isOnline && (
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold text-slate-800">{userName}</h2>

          {isTyping ? (
            <p className="text-xs text-indigo-600">Typing...</p>
          ) : isOnline ? (
            <p className="text-xs text-emerald-600">Online</p>
          ) : null}
        </div>

        <button
          type="button"
          aria-label="More options"
          className="rounded-xl px-3 py-2 text-xl text-slate-500 transition hover:bg-slate-100"
        >
          ⋯
        </button>
      </header>

      {/* Messages */}
      <section
        ref={messagesContainerRef}
        onScroll={handleScroll}
        aria-label="Chat messages"
        className="flex flex-1 flex-col gap-5 overflow-y-auto bg-slate-50/70 px-4 py-6 sm:px-8"
      >
        {loadingChat || !chatId || loadingMessages ? (
          <div className="m-auto flex flex-col items-center gap-3 text-slate-400">
            <LoaderCircle size={28} className="animate-spin text-indigo-600" />

            <p className="text-sm">
              {loadingChat ? "Opening conversation..." : "Loading messages..."}
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className="m-auto text-center">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-3xl shadow-sm">
              👋
            </div>

            <p className="font-medium text-slate-700">
              Say hello to {userName}
            </p>

            <p className="mt-1 text-sm text-slate-400">
              Start the conversation with a message.
            </p>
          </div>
        ) : (
          messages.map((item) => {
            const isMine = String(item.senderId) === currentUserId;

            return (
              <div
                key={item._id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[70%] ${
                    isMine
                      ? "rounded-br-md bg-indigo-600 text-white"
                      : "rounded-bl-md border border-slate-100 bg-white text-slate-700"
                  }`}
                >
                  {/* Message image */}
                  {item.image?.url && (
                    <a
                      href={item.image.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <img
                        src={item.image.url}
                        alt="Shared image"
                        loading="lazy"
                        onLoad={handleImageLoad}
                        className="mb-2 max-h-80 w-full rounded-xl object-contain"
                      />
                    </a>
                  )}

                  {/* Message text */}
                  {item.text && (
                    <p className="whitespace-pre-wrap wrap-break-word text-sm leading-6">
                      {item.text}
                    </p>
                  )}

                  {/* Message time and status */}
                  <div
                    className={`mt-1 flex flex-wrap items-center justify-end gap-1 text-[10px] ${
                      isMine ? "text-indigo-200" : "text-slate-400"
                    }`}
                  >
                    <span>{formatTime(item.createdAt)}</span>

                    {isMine && (
                      <>
                        <span>·</span>

                        {item.seen && item.seenAt ? (
                          <span
                            className="font-semibold text-sky-200"
                            title={`Seen at ${formatSeenAt(item.seenAt)}`}
                          >
                            ✓✓ Seen at {formatSeenAt(item.seenAt)}
                          </span>
                        ) : (
                          <span>✓ Sent</span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white p-3 sm:p-5">
        <form
          onSubmit={handleSend}
          className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-50"
        >
          {/* Image preview */}
          {imagePreview && (
            <div className="relative mb-2 ml-2 inline-block">
              <img
                src={imagePreview}
                alt="Selected image preview"
                className="h-24 w-24 rounded-xl border border-slate-200 object-cover"
              />

              <button
                type="button"
                onClick={removeImage}
                aria-label="Remove selected image"
                className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageChange}
            />

            {/* Upload button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={!chatId || loadingChat || sendingMessage}
              aria-label="Upload image"
              title="Upload image"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-indigo-100 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ImagePlus size={21} />
            </button>

            {/* Message input */}
            <textarea
              value={message}
              onChange={(e) => handleTyping(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={`Message ${userName}...`}
              aria-label="Write a message"
              rows={1}
              disabled={!chatId || loadingChat || sendingMessage}
              className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-3 py-2.5 text-sm text-slate-700 outline-none placeholder:text-slate-400"
            />

            {/* Send button */}
            <button
              type="submit"
              disabled={
                (!message.trim() && !selectedImage) ||
                !chatId ||
                loadingChat ||
                sendingMessage
              }
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {sendingMessage ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path
                    d="M22 2 15 22l-4-9-9-4 20-7ZM22 2 11 13"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          </div>
        </form>

        <p className="mt-2 text-center text-[11px] text-slate-400">
          Press Enter to send · Shift + Enter for a new line
        </p>
      </footer>
    </div>
  );
}
