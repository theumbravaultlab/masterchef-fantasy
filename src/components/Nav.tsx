"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/scoreboard", label: "Scoreboard", icon: "🏆" },
  { href: "/log", label: "Log Episode", icon: "📝" },
  { href: "/history", label: "History", icon: "🕓" },
  { href: "/finals", label: "Finals", icon: "🏅" },
  { href: "/settings", label: "Settings", icon: "⚙️" },
  { href: "/draft", label: "Draft", icon: "🎲" },
];

export default function Nav() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;

    function update() {
      if (!el) return;
      setCanScrollLeft(el.scrollLeft > 2);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    }

    update();
    el.addEventListener("scroll", update, { passive: true });
    // ResizeObserver (rather than a window "resize" listener) catches every
    // layout change that affects overflow — viewport resize, but also font
    // loading, zoom, or content changes — and reports accurate box sizes
    // the moment it starts observing, avoiding a stale first measurement.
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  // Fades whichever edge(s) still have hidden tabs, so an overflowing tab
  // bar visibly hints "more this way" instead of clipping abruptly — and
  // stays a plain flat edge once nothing is cut off (e.g. on wide screens).
  const fadeStops = [
    canScrollLeft ? "transparent 0%, black 24px" : "black 0%",
    canScrollRight ? "black calc(100% - 24px), transparent 100%" : "black 100%",
  ].join(", ");
  const maskImage = `linear-gradient(to right, ${fadeStops})`;

  return (
    <nav
      ref={navRef}
      className="flex border-b px-3 shrink-0 overflow-x-auto"
      style={{
        background: "var(--surface)",
        borderColor: "var(--border)",
        boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
        maskImage,
        WebkitMaskImage: maskImage,
      }}
    >
      {TABS.map((t) => {
        const active = pathname?.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className="whitespace-nowrap flex items-center gap-1.5 px-3 py-2.5 text-[0.75rem] uppercase tracking-[1px] border-b-[3px] transition-colors"
            style={{
              color: active ? "var(--gold)" : "var(--muted)",
              borderColor: active ? "var(--gold)" : "transparent",
            }}
          >
            <span aria-hidden="true" style={{ fontSize: "0.9rem", opacity: active ? 1 : 0.7 }}>
              {t.icon}
            </span>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
