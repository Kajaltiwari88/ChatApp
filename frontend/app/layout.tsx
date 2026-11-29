import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "../context/AuthContext";
import { SocketProvider } from "@/context/SocketContext";

export const metadata: Metadata = {
  title: "Chat App",
  description:
    "A modern real-time chat application that makes communication simple and seamless. Connect with friends, send instant messages, and see who's online with a fast, responsive messaging experience.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          <SocketProvider>
            {children}
            <Toaster position="top-right" reverseOrder={false} />
          </SocketProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
