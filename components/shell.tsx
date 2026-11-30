"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Kanban, LayoutDashboard, Plug, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { api } from "@/lib/view";
import { AccessProvider, useAccess } from "./access";
import { TipProvider } from "./ui/tooltip";

const links = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/meetings/new", label: "New meeting", icon: Plus },
  { href: "/board", label: "Board", icon: Kanban },
  { href: "/integrations", label: "Connections", icon: Plug },
];

function active(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function AccessLink({ className }: { className?: string }) {
  const access = useAccess();
  const router = useRouter();
  if (!access.ready) return null;
  if (access.canWrite) {
    return (
      <button
        type="button"
        className={cn("press text-sm font-semibold", className)}
        onClick={() => {
          void api("/api/auth/logout", { method: "POST" }).finally(() => {
            router.refresh();
            window.location.assign("/");
          });
        }}
      >
        Sign out
      </button>
    );
  }
  if (!access.authConfigured) return null;
  return (
    <Link href="/sign-in" className={cn("press text-sm font-semibold", className)}>
      Sign in
    </Link>
  );
}

function Banner() {
  const access = useAccess();
  const pathname = usePathname();
  if (!access.ready || access.canWrite || pathname === "/sign-in") return null;
  const message = access.authConfigured
    ? "This studio is read only until you sign in."
    : "This demo is read only. Set an admin password before anyone can change it.";
  return (
    <div role="status" className="mb-4 rounded-2xl border border-line bg-[#fbf6ea] px-4 py-3 text-sm leading-6 text-[#7a5b16]">
      <p>{message}</p>
      {access.authConfigured ? (
        <Link href="/sign-in" className="mt-1 inline-block font-semibold text-indigo">
          Sign in
        </Link>
      ) : null}
    </div>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <TipProvider>
      <a href="#content" className="skip-link">
        Skip to content
      </a>
      <div className="min-h-screen lg:grid lg:grid-cols-[232px_1fr]">
        <aside className="sticky top-0 hidden h-screen flex-col bg-indigo-deep text-[#f4efe4] lg:flex">
          <div className="px-5 pb-4 pt-6">
            <p className="text-[11px] font-semibold text-[#c8c2b4]">Marlow Studio</p>
            <p className="mt-2 font-display text-[1.55rem] leading-none">Meeting to Execution</p>
          </div>
          <nav className="mt-4 flex flex-col gap-1 px-3" aria-label="Studio">
            {links.map((link) => {
              const Icon = link.icon;
              const on = active(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "press flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm",
                    on ? "bg-white/10 text-white" : "text-[#d9d3c6]",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto px-5 pb-6">
            <AccessLink className="text-[#f4efe4]" />
            <p className="mt-3 text-xs leading-5 text-[#b7b0a2]">A fictional studio. Nothing leaves until you approve it.</p>
          </div>
        </aside>
        <div className="min-w-0">
          <header className="flex items-center justify-between gap-3 px-4 py-3 lg:hidden">
            <div>
              <p className="text-[11px] font-semibold text-ink-faint">Marlow Studio</p>
              <p className="font-display text-xl leading-none">Meeting to Execution</p>
            </div>
            <AccessLink className="text-indigo" />
          </header>
          <main id="content" className="min-w-0 px-4 pb-28 pt-2 lg:px-8 lg:pb-16 lg:pt-8">
            <Banner />
            {children}
          </main>
        </div>
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-paper-raised/95 px-2 py-2 backdrop-blur lg:hidden" aria-label="Studio">
          {links.map((link) => {
            const Icon = link.icon;
            const on = active(pathname, link.href);
            return (
              <Link key={link.href} href={link.href} aria-current={on ? "page" : undefined} className={cn("press flex flex-col items-center gap-1 rounded-xl py-1 text-[11px]", on ? "text-indigo" : "text-ink-soft")}>
                <Icon className="h-4 w-4" aria-hidden />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </TipProvider>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <AccessProvider>
      <Frame>{children}</Frame>
    </AccessProvider>
  );
}
