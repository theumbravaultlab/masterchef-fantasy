"use client";

import { useSeason } from "@/lib/season-context";

export default function Toast() {
  const { toastMsg } = useSeason();
  return (
    <div
      className={`toast ${toastMsg ? "show" : ""}`}
      style={{ background: toastMsg?.isErr ? "var(--red)" : "var(--green)" }}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {toastMsg?.text}
    </div>
  );
}
