"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Save, X, UserRound } from "lucide-react";
import toast from "react-hot-toast";

import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

type Profile = {
  id: string;
  name: string;
  email: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, refreshUser } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);

  // Use the existing AuthContext user. No extra GET request.
  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    setProfile({
      id: user.id,
      name: user.name,
      email: user.email,
    });
    setName(user.name);
    setFetching(false);
  }, [user, loading, router]);

  const handleSave = async () => {
    const trimmedName = name.trim();

    if (trimmedName.length < 2 || trimmedName.length > 50) {
      toast.error("Name must be between 2 and 50 characters.");
      return;
    }

    try {
      setSaving(true);

      // Backend validates the name and identifies the user from the cookie.
      await api.patch("/auth/update-profile", { name: trimmedName });

      // Refresh the context after updating the profile.
      const updatedUser = await refreshUser();

      if (!updatedUser) {
        toast.error("Profile saved, but could not refresh user details.");
        return;
      }

      setProfile({
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
      });
      setName(updatedUser.name);
      setEditing(false);

      toast.success("Profile updated successfully!");
    } catch {
      toast.error("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || fetching || !profile) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Loading your profile...</p>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={() => router.push("/chat")}
          className="mb-6 text-sm font-medium text-violet-600 hover:text-violet-700"
        >
          ← Back to chats
        </button>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-8 sm:px-8">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/20 text-white">
                <UserRound size={32} />
              </div>

              <div className="min-w-0 text-white">
                <h1 className="text-2xl font-semibold">My Profile</h1>
                <p className="mt-1 text-sm text-violet-100">
                  Manage your account information
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Full name
              </label>

              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={!editing || saving}
                maxLength={50}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Email address
              </label>

              <input
                id="profile-email"
                type="email"
                value={profile.email}
                disabled
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-500"
              />

              <p className="mt-2 text-xs text-slate-400">
                Your email address cannot be edited here.
              </p>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
              {editing ? (
                <>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setName(profile.name);
                      setEditing(false);
                    }}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-600 disabled:opacity-50"
                  >
                    <X size={16} />
                    Cancel
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSave}
                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
                  >
                    <Save size={16} />
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-700"
                >
                  <Pencil size={16} />
                  Edit profile
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
