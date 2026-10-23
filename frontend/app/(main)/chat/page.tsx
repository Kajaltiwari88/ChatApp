"use client";

import { useState, type FormEvent } from "react";
import { useChat } from "@/context/ChatContext";

interface Message {
  id: number;
  text: string;
  sender: "me" | "other";
  time: string;
}

export default function ChatPage() {
  const { selectedUser, chatId } = useChat();
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);

  function handleSend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const text = message.trim();
    if (!text) return;

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        text,
        sender: "me",
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ]);

    setMessage("");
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

  const userName = selectedUser.name || "User";

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-white">
      {/* Chat header */}
      <header className="flex items-center gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
          {userName.charAt(0).toUpperCase()}
          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold text-slate-800">{userName}</h2>
          <p className="text-xs text-emerald-600">Available to chat</p>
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
        aria-label="Chat messages"
        className="flex flex-1 flex-col gap-5 overflow-y-auto bg-slate-50/70 px-4 py-6 sm:px-8"
      >
        <div className="flex justify-center">
          <span className="rounded-full bg-white px-4 py-1.5 text-xs text-slate-400 shadow-sm">
            Conversation started
          </span>
        </div>

        {messages.length === 0 && (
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
        )}

        {messages.map((item) => {
          const isMine = item.sender === "me";

          return (
            <div
              key={item.id}
              className={`flex ${isMine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[70%] ${
                  isMine
                    ? "rounded-br-md bg-indigo-600 text-white"
                    : "rounded-bl-md border border-slate-100 bg-white text-slate-700"
                }`}
              >
                <p className="whitespace-pre-wrap wrap-break-word text-sm leading-6">
                  {item.text}
                </p>

                <p
                  className={`mt-1 text-right text-[10px] ${
                    isMine ? "text-indigo-200" : "text-slate-400"
                  }`}
                >
                  {item.time}
                  {isMine && " · ✓"}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      <footer className="border-t border-slate-200 bg-white p-3 sm:p-5">
        <form
          onSubmit={handleSend}
          className="mx-auto flex max-w-5xl items-end gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-2 focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-50"
        >
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder={`Message ${userName}...`}
            aria-label="Write a message"
            rows={1}
            className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-3 py-2.5 text-sm text-slate-700 outline-none placeholder:text-slate-400"
          />

          <button
            type="submit"
            disabled={!message.trim()}
            aria-label="Send message"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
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
          </button>
        </form>

        <p className="mt-2 text-center text-[11px] text-slate-400">
          Press Enter to send · Shift + Enter for a new line
        </p>
      </footer>
    </div>
  );
}
