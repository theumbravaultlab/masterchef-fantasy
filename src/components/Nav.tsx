"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/scoreboard", label: "Scoreboard" },
  { href: "/log", label: "Log Episode" },
  { href: "/history", label: "History" },
  { href: "/finals", label: "Finals" },
  { href: "/settings", label: "Settings" },
  { href: "/draft", label: "Draft" },
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <nav className="flex border-b px-3 shrink-0 overflow-x-auto" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
      {TABS.map((t) => {
        const active = pathname?.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className="whitespace-nowrap px-3 py-2 text-[0.75rem] uppercase tracking-[1px] border-b-[3px] transition-colors"
            style={{
              color: active ? "var(--gold)" : "var(--muted)",
              borderColor: active ? "var(--gold)" : "transparent",
            }}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
