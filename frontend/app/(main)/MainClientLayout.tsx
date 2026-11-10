"use client";

import ChatSidebar from "@/components/ChatSidebar";

export default function MainClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex h-dvh overflow-hidden bg-slate-50">
      <ChatSidebar />

      <section className="min-w-0 flex-1 overflow-y-auto">{children}</section>
    </main>
  );
}
