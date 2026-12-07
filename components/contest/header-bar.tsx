"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeSwitch } from "@/components/contest/theme-switch";

export function HeaderBar({ name }: { name: string | null }) {
  const pathname = usePathname();
  const problems = pathname === "/problems" || pathname.startsWith("/problems/");
  const leaderboard = pathname === "/leaderboard";

  return (
    <header className="sticky top-0 z-99 flex items-center gap-4 border-b border-base-300 bg-base-300 px-4 py-3 text-sm">
      <Link href="/" className="font-mono text-base font-semibold tracking-tight">
        CodeStart
      </Link>
      {name ? (
        <Link href="/problems" className={linkClass(problems)}>
          Problems
        </Link>
      ) : null}
      {name ? (
        <Link href="/leaderboard" className={linkClass(leaderboard)}>
          Leaderboard
        </Link>
      ) : null}
      <div className="ml-auto flex items-center gap-3">
        <ThemeSwitch />
        {name ? <span>{name}</span> : null}
      </div>
    </header>
  );
}

function linkClass(active: boolean) {
  return `text-sm hover:text-primary hover:underline ${active ? "text-primary underline" : ""}`;
}
