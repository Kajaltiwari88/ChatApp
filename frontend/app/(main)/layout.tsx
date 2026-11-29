import { type ReactNode } from "react";
import { ChatProvider } from "@/context/ChatContext";
import MainClientLayout from "./MainClientLayout";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <ChatProvider>
      <MainClientLayout>{children}</MainClientLayout>
    </ChatProvider>
  );
}
