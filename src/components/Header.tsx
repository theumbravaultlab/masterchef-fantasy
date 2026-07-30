"use client";

import { useSeason } from "@/lib/season-context";

export default function Header() {
  const { activeSeason, seasons, switchSeason } = useSeason();

  return (
    <header
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b-2 px-4 py-2 shrink-0 sm:flex-nowrap sm:px-5"
      style={{
        borderColor: "var(--gold)",
        background: "linear-gradient(135deg, #1a0000, #0a0a0a 50%, #001a33)",
        boxShadow: "0 2px 10px rgba(0,0,0,0.5)",
      }}
    >
      <h1 className="order-1 shrink-0 text-[0.85rem] sm:text-[1.1rem] tracking-[2px] uppercase" style={{ color: "var(--gold)" }}>
        MasterChef <span style={{ color: "var(--text)" }}>Fantasy</span>
      </h1>

      <div className="order-3 sm:order-2 basis-full sm:basis-auto text-center leading-tight">
        <div className="text-[0.7rem] uppercase tracking-[2px]" style={{ color: "var(--muted)" }}>
          {activeSeason?.name ?? "No season yet"}
        </div>
        <div className="text-[0.85rem] font-bold tracking-[1px]" style={{ color: "var(--gold)" }}>
          {activeSeason?.subtitle ?? ""}
        </div>
      </div>

      <div className="order-2 sm:order-3 ml-auto sm:ml-0 flex items-center gap-2">
        {seasons.length > 1 && activeSeason && (
          <div className="season-select-wrap">
            <select
              className="season-select"
              value={activeSeason.id}
              onChange={(e) => switchSeason(e.target.value)}
              aria-label="Switch season"
              title="Switch season"
            >
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <span className="header-badge">{activeSeason?.badge ?? "—"}</span>
      </div>
    </header>
  );
}
