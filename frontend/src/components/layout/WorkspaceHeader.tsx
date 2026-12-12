"use client";

import Link from "next/link";
import { SignOutButton, UserButton } from "@clerk/nextjs";
import { Handshake, LogOut } from "lucide-react";

type WorkspaceTab = "dashboard" | "listings" | "matches" | "connections";

const NAV_ITEMS: { key: WorkspaceTab; href: string; label: string }[] = [
  { key: "dashboard", href: "/dashboard", label: "Dashboard" },
  { key: "listings", href: "/listings", label: "Needs & Offers" },
  { key: "matches", href: "/matches", label: "Matches" },
  { key: "connections", href: "/connections", label: "Connections" },
];

export default function WorkspaceHeader({ active }: { active: WorkspaceTab }) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060608]/85 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-5">
          <Link href="/" className="inline-flex items-center gap-2 font-bold text-white">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white text-black">
              <Handshake size={13} />
            </span>
            DealFlow
          </Link>
          <nav aria-label="Workspace navigation" className="flex flex-wrap items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isCurrent = item.key === active;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    isCurrent
                      ? "bg-white/15 text-white"
                      : "text-white/60 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <UserButton />
          <SignOutButton redirectUrl="/">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/85 hover:bg-white/10"
            >
              <LogOut size={13} /> Sign out
            </button>
          </SignOutButton>
        </div>
      </div>
    </header>
  );
}
