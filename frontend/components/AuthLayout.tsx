import Link from "next/link";
import { MessageCircle } from "lucide-react";
import type { ReactNode } from "react";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export default function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen bg-slate-50">
      <section className="hidden w-1/2 flex-col justify-between bg-violet-700 p-12 text-white lg:flex">
        <Link href="/login" className="flex items-center gap-3">
          <MessageCircle size={32} />
          <span className="text-2xl font-bold">ChatApp</span>
        </Link>

        <div className="max-w-lg">
          <h2 className="text-5xl font-bold leading-tight">
            Conversations that bring people closer.
          </h2>
          <p className="mt-5 text-lg text-violet-100">
            Connect, share ideas, and stay in touch with your people.
          </p>
        </div>

        <p className="text-sm text-violet-200">© 2026 ChatApp</p>
      </section>

      <section className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link
            href="/login"
            className="mb-10 flex items-center justify-center gap-2 text-xl font-bold text-violet-700 lg:hidden"
          >
            <MessageCircle size={26} />
            ChatApp
          </Link>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>

          <p className="mt-2 text-sm text-slate-500">{subtitle}</p>

          <div className="mt-8">{children}</div>

          <div className="mt-6 text-center text-sm text-slate-500">
            {footer}
          </div>
        </div>
      </section>
    </main>
  );
}
