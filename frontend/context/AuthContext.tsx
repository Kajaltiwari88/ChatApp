"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";

import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  isAuth: boolean;
  setUser: Dispatch<SetStateAction<AuthUser | null>>;
  setIsAuth: Dispatch<SetStateAction<boolean>>;
  login: (email: string, password: string) => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_ROUTES = ["/login", "/signup", "/verify-otp"];
const PROTECTED_ROUTES = ["/chat", "/profile"];

// Share an in-flight request between effect executions.
let meRequest: Promise<AuthUser | null> | null = null;

function getCurrentUser(): Promise<AuthUser | null> {
  if (!meRequest) {
    meRequest = api
      .get("/auth/me")
      .then(({ data }) => (data.user ?? data) as AuthUser)
      .catch(() => null)
      .finally(() => {
        meRequest = null;
      });
  }

  return meRequest;
}

function matchesRoute(pathname: string, routes: string[]) {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuth, setIsAuth] = useState(false);
  const [loading, setLoading] = useState(true);

  const pathname = usePathname();
  const router = useRouter();

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    const currentUser = await getCurrentUser();

    setUser(currentUser);
    setIsAuth(!!currentUser);

    return currentUser;
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<void> => {
      setLoading(true);

      try {
        const { data } = await api.post("/auth/login", {
          email,
          password,
        });

        const currentUser = (data?.user ?? data) as AuthUser;

        if (!currentUser?.id || !currentUser?.email) {
          throw new Error(
            "The login API must return the authenticated user with id and email.",
          );
        }

        setUser(currentUser);
        setIsAuth(true);
      } catch (error) {
        setUser(null);
        setIsAuth(false);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
      setIsAuth(false);
      setLoading(false);
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    let active = true;

    async function initializeAuth() {
      if (matchesRoute(pathname, AUTH_ROUTES)) {
        setLoading(false);
        return;
      }

      if (!matchesRoute(pathname, PROTECTED_ROUTES)) {
        setLoading(false);
        return;
      }

      setLoading(true);

      const currentUser = await getCurrentUser();

      if (active) {
        setUser(currentUser);
        setIsAuth(!!currentUser);
        setLoading(false);
      }
    }

    void initializeAuth();

    return () => {
      active = false;
    };
  }, [pathname]);

  // Redirect authenticated users away from auth pages.
  useEffect(() => {
    if (!loading && isAuth && matchesRoute(pathname, AUTH_ROUTES)) {
      router.replace("/chat");
    }
  }, [loading, isAuth, pathname, router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuth,
        setUser,
        setIsAuth,
        login,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
