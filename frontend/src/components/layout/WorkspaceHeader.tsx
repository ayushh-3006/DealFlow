"use client";

import { useState } from "react";
import Link from "next/link";
import { SignOutButton, UserButton } from "@clerk/nextjs";
import { Handshake, LogOut, Menu, X } from "lucide-react";

type WorkspaceTab = "dashboard" | "listings" | "matches" | "connections";

const NAV_ITEMS: { key: WorkspaceTab; href: string; label: string }[] = [
  { key: "dashboard", href: "/dashboard", label: "Dashboard" },
  { key: "listings", href: "/listings", label: "Needs & Offers" },
  { key: "matches", href: "/matches", label: "Matches" },
  { key: "connections", href: "/connections", label: "Connections" },
];

export default function WorkspaceHeader({ active }: { active: WorkspaceTab }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060608]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-5">
          <Link href="/" className="inline-flex shrink-0 items-center gap-2 font-bold text-white">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white text-black">
              <Handshake size={13} />
            </span>
            <span>DealFlow</span>
          </Link>

          <nav aria-label="Workspace navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const isCurrent = item.key === active;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition ${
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

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <UserButton />
          <SignOutButton redirectUrl="/">
            <button
              type="button"
              className="hidden items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/85 hover:bg-white/10 sm:inline-flex"
            >
              <LogOut size={13} /> Sign out
            </button>
          </SignOutButton>
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="workspace-mobile-nav"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] text-white/85 hover:bg-white/10 md:hidden"
          >
            {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="workspace-mobile-nav"
          className="border-t border-white/10 bg-[#060608]/95 px-4 py-3 md:hidden"
        >
          <nav aria-label="Mobile workspace navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isCurrent = item.key === active;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isCurrent
                      ? "bg-white/15 text-white"
                      : "text-white/70 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-3 border-t border-white/10 pt-3 sm:hidden">
            <SignOutButton redirectUrl="/">
              <button
                type="button"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-xs font-medium text-white/85 hover:bg-white/10"
              >
                <LogOut size={13} /> Sign out
              </button>
            </SignOutButton>
          </div>
        </div>
      )}
    </header>
  );
}
