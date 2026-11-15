"use client";

import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "./AuthContext";

interface SocketContextType {
  socket: Socket | null;
  onlineUsers: string[];
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  onlineUsers: [],
});

interface SocketProviderProps {
  children: ReactNode;
}

export const SocketProvider = ({ children }: SocketProviderProps) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  useEffect(() => {
    const userId = user?.id;

    if (!userId) {
      console.log("User ID missing");
      return;
    }

    const newSocket = io(process.env.NEXT_PUBLIC_CHAT_SERVER_URL as string, {
      query: { userId: String(userId) },
      transports: ["websocket"],
    });

    newSocket.on("connect", () => {
      console.log("CONNECTED SOCKET:", newSocket.id);
    });

    newSocket.on("newMessage", (message) => {
      console.log("SOCKET CONTEXT RECEIVED MESSAGE:", message);
    });

    newSocket.on("getOnlineUsers", (users: string[]) => {
      //   console.log("Online users received:", users);
      setOnlineUsers(users);
    });

    newSocket.on("connect_error", (error) => {
      console.error("Connection failed:", error.message);
    });

    newSocket.on("disconnect", (reason) => {
      console.log("Disconnected:", reason);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      setSocket(null);
    };
  }, [user?.id]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
};

export const SocketData = () => useContext(SocketContext);
