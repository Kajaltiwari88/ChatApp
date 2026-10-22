"use client";

import ChatSidebar from "@/components/ChatSidebar";
import { useChat } from "@/context/ChatContext";

export default function MainClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { selectedUser, setSelectedUser } = useChat();

  return (
    <main className="flex h-dvh overflow-hidden bg-slate-50">
      <ChatSidebar
        selectedUserId={selectedUser?._id}
        onSelectUser={setSelectedUser}
      />
      <section className="min-w-0 flex-1 overflow-y-auto">{children}</section>
    </main>
  );
}
