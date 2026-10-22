"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  MessageCircle,
  Plus,
  Search,
  X,
  ChevronRight,
  LogOut,
  Users,
  Check,
  LoaderCircle,
  Menu,
  UserRound,
} from "lucide-react";

import { getAllUsers, type ChatUser } from "@/lib/user.api";
import { useAuth } from "@/context/AuthContext";

type SidebarChat = {
  user: ChatUser;
  lastMessage?: string;
  unreadCount?: number;
  isOnline?: boolean;
};

interface ChatSidebarProps {
  onSelectUser?: (user: ChatUser) => void;
  selectedUserId?: string;
  chats?: SidebarChat[];
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

const avatarColors = [
  "bg-violet-100 text-violet-700",
  "bg-indigo-100 text-indigo-700",
  "bg-fuchsia-100 text-fuchsia-700",
  "bg-sky-100 text-sky-700",
  "bg-rose-100 text-rose-700",
];

function getAvatarColor(name: string) {
  const index = name
    .split("")
    .reduce((sum, char) => sum + char.charCodeAt(0), 0);

  return avatarColors[index % avatarColors.length];
}

export default function ChatSidebar({
  onSelectUser,
  selectedUserId,
  chats,
}: ChatSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const [showAllUsers, setShowAllUsers] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [allUsers, setAllUsers] = useState<ChatUser[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<ChatUser[]>([]);
  const [search, setSearch] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Close the drawer after navigating to another route.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Load users when the discovery panel is opened.
  useEffect(() => {
    if (!showAllUsers || allUsers.length > 0) return;

    let active = true;

    const fetchUsers = async () => {
      setLoadingUsers(true);

      try {
        const users = await getAllUsers();

        if (active) {
          setAllUsers(users.filter((item) => item._id !== user?.id));
        }
      } catch {
        if (active) {
          toast.error("Couldn't load users. Please try again.");
        }
      } finally {
        if (active) setLoadingUsers(false);
      }
    };

    void fetchUsers();

    return () => {
      active = false;
    };
  }, [showAllUsers, allUsers.length, user?.id]);

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return allUsers;

    return allUsers.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query),
    );
  }, [allUsers, search]);

  const visibleChats = useMemo(() => {
    const sourceChats: SidebarChat[] =
      chats ??
      selectedUsers.map((selectedUser) => ({
        user: selectedUser,
      }));

    const query = search.trim().toLowerCase();

    return sourceChats.filter(
      (chat) =>
        chat.user.name.toLowerCase().includes(query) ||
        chat.user.email.toLowerCase().includes(query),
    );
  }, [chats, selectedUsers, search]);

  const addUser = (selectedUser: ChatUser) => {
    setSelectedUsers((previous) => {
      if (previous.some((item) => item._id === selectedUser._id)) {
        return previous;
      }

      return [selectedUser, ...previous];
    });

    onSelectUser?.(selectedUser);
    setSearch("");
    setShowAllUsers(false);
    setMobileOpen(false);
  };

  const handleSelectChat = (chatUser: ChatUser) => {
    onSelectUser?.(chatUser);
    setMobileOpen(false);
  };

  const openProfile = () => {
    setMobileOpen(false);
    router.push("/profile");
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();
      toast.success("Logged out successfully");
      router.replace("/login");
    } catch {
      toast.error("Logout failed. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <>
      {/* Mobile hamburger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open sidebar"
        className="fixed left-4 top-4 z-40 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-md transition hover:bg-violet-50 hover:text-violet-700 md:hidden"
      >
        <Menu size={21} />
      </button>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close sidebar backdrop"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Sidebar drawer on mobile; permanent sidebar on desktop */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh w-[min(88vw,340px)] flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out md:relative md:z-auto md:w-[320px] md:shrink-0 md:translate-x-0 md:shadow-none ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <header className="flex h-19 shrink-0 items-center justify-between border-b border-slate-100 px-5">
          <button
            type="button"
            onClick={() => {
              setShowAllUsers(false);
              setSearch("");
            }}
            className="flex items-center gap-3 text-left"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-700 text-white shadow-md shadow-violet-200">
              <MessageCircle size={22} />
            </span>

            <span>
              <span className="block text-lg font-bold tracking-tight text-slate-900">
                ChatApp
              </span>
              <span className="block text-xs text-slate-500">
                Stay connected
              </span>
            </span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setShowAllUsers((previous) => !previous);
                setSearch("");
              }}
              aria-label={showAllUsers ? "Close people" : "Add people"}
              title={showAllUsers ? "Close people" : "Add people"}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                showAllUsers
                  ? "bg-violet-700 text-white"
                  : "bg-violet-50 text-violet-700 hover:bg-violet-100"
              }`}
            >
              {showAllUsers ? <X size={19} /> : <Plus size={20} />}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 md:hidden"
            >
              <X size={19} />
            </button>
          </div>
        </header>

        {/* Search */}
        <div className="px-4 pb-4 pt-5">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-violet-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-violet-50">
            <Search size={17} className="shrink-0 text-slate-400" />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                showAllUsers ? "Search people..." : "Search chats..."
              }
              aria-label="Search"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        {/* List heading */}
        <div className="flex items-center justify-between px-5 pb-3">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              {showAllUsers ? "Discover people" : "Your conversations"}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {showAllUsers
                ? "Find someone new"
                : `${visibleChats.length} conversations`}
            </p>
          </div>

          {showAllUsers ? (
            <Users size={18} className="text-violet-600" />
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowAllUsers(true);
                setSearch("");
              }}
              aria-label="Discover people"
              className="rounded-lg p-2 text-slate-400 hover:bg-violet-50 hover:text-violet-700"
            >
              <Plus size={18} />
            </button>
          )}
        </div>

        {/* Scrollable list */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          {showAllUsers ? (
            loadingUsers ? (
              <div className="flex flex-col items-center gap-3 py-14 text-slate-400">
                <LoaderCircle
                  size={25}
                  className="animate-spin text-violet-600"
                />
                <p className="text-sm">Finding people...</p>
              </div>
            ) : visibleUsers.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <Users size={30} className="mx-auto text-violet-400" />
                <p className="mt-3 font-semibold text-slate-800">
                  No people found
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Try another name or email.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {visibleUsers.map((item) => {
                  const added = selectedUsers.some(
                    (selected) => selected._id === item._id,
                  );

                  return (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => addUser(item)}
                      className="group flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-violet-50"
                    >
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${getAvatarColor(item.name)}`}
                      >
                        {getInitials(item.name)}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-800">
                          {item.name}
                        </span>
                        <span className="mt-1 block truncate text-xs text-slate-500">
                          {item.email}
                        </span>
                      </span>

                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          added
                            ? "bg-violet-100 text-violet-700"
                            : "bg-slate-100 text-slate-500 group-hover:bg-violet-700 group-hover:text-white"
                        }`}
                      >
                        {added ? <Check size={16} /> : <Plus size={17} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )
          ) : visibleChats.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <MessageCircle size={27} />
              </span>

              <p className="mt-4 font-semibold text-slate-800">
                No conversations yet
              </p>
              <p className="mt-1 text-sm leading-5 text-slate-500">
                Start a conversation with someone.
              </p>

              <button
                type="button"
                onClick={() => {
                  setShowAllUsers(true);
                  setSearch("");
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800"
              >
                <Plus size={16} />
                Find people
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              {visibleChats.map((chat) => {
                const chatUser = chat.user;
                const selected = selectedUserId === chatUser._id;
                const unread = chat.unreadCount ?? 0;

                return (
                  <button
                    key={chatUser._id}
                    type="button"
                    onClick={() => handleSelectChat(chatUser)}
                    className={`group flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                      selected
                        ? "bg-violet-50 ring-1 ring-violet-100"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${getAvatarColor(chatUser.name)}`}
                    >
                      {getInitials(chatUser.name)}

                      {chat.isOnline !== undefined && (
                        <span
                          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
                            chat.isOnline ? "bg-emerald-500" : "bg-slate-300"
                          }`}
                        />
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate text-sm ${
                            unread
                              ? "font-bold text-slate-900"
                              : "font-semibold text-slate-800"
                          }`}
                        >
                          {chatUser.name}
                        </span>

                        {unread > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-700 px-1.5 text-[10px] font-bold text-white">
                            {unread > 99 ? "99+" : unread}
                          </span>
                        )}
                      </span>

                      <span
                        className={`mt-1 block truncate text-xs ${
                          unread
                            ? "font-medium text-slate-700"
                            : "text-slate-500"
                        }`}
                      >
                        {chat.lastMessage || "Start a conversation"}
                      </span>
                    </span>

                    <ChevronRight
                      size={16}
                      className={`shrink-0 ${
                        selected
                          ? "text-violet-600"
                          : "text-slate-300 group-hover:text-violet-500"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Clickable profile */}
        <footer className="shrink-0 border-t border-slate-200 bg-slate-50 p-3">
          <button
            type="button"
            onClick={openProfile}
            className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-violet-200 hover:bg-violet-50"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-700 text-sm font-bold text-white">
              {user?.name ? getInitials(user.name) : "ME"}
            </span>

            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-900">
                {user?.name || "My profile"}
              </span>
              <span className="mt-0.5 block truncate text-xs text-slate-500">
                View and edit profile
              </span>
            </span>

            <UserRound size={17} className="shrink-0 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60"
          >
            {loggingOut ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <LogOut size={17} />
            )}

            {loggingOut ? "Logging out..." : "Log out"}
          </button>
        </footer>
      </aside>
    </>
  );
}
