import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { ChatProvider } from "@/context/ChatContext";
import MainClientLayout from "./MainClientLayout";
import { SocketProvider } from "@/context/SocketContext";

async function ProtectedContent({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value;

  if (!token) {
    redirect("/login");
  }

  return (
    <SocketProvider>
      <ChatProvider>
        <MainClientLayout>{children}</MainClientLayout>
      </ChatProvider>
    </SocketProvider>
  );
}

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <ProtectedContent>{children}</ProtectedContent>
    </Suspense>
  );
}
