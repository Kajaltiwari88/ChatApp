"use client";

import { MessageCircle } from "lucide-react";
import { useChat } from "@/context/ChatContext";

export default function ChatPage() {
  const { selectedUser } = useChat();

  return (
    <section className="flex h-full min-w-0 flex-1 items-center justify-center bg-slate-50 p-6">
      {selectedUser ? (
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-violet-100 text-xl font-bold text-violet-700">
            {selectedUser.name
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0])
              .join("")
              .toUpperCase()}
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900">
            {selectedUser.name}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Your conversation will appear here.
          </p>
        </div>
      ) : (
        <div className="max-w-sm text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-100 text-violet-700">
            <MessageCircle size={36} />
          </div>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            A little closer, one message at a time.
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Select a conversation or click + to find someone new.
          </p>
        </div>
      )}
    </section>
  );
}
