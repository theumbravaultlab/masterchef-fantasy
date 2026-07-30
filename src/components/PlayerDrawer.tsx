"use client";

import { useEffect, useState } from "react";
import { useSeason } from "@/lib/season-context";
import { CHALLENGE_EVENTS, TEAM_EVENTS } from "@/lib/types";
import { contestantAvatar } from "@/lib/avatar";
import { contestantPoints, eventLabel, eventPts, finalistPlace, isEliminated } from "@/lib/scoring";

export default function PlayerDrawer({ contestantId, onClose }: { contestantId: string | null; onClose: () => void }) {
  const { activeSeason, contestants, episodes, draftPicks } = useSeason();
  // Keep the last-opened contestant rendered while the panel is animating
  // closed (`show` class removed but the drawer stays mounted so the CSS
  // transition has something to transition from). Updating state directly
  // during render — rather than in an effect — is React's documented
  // pattern for "adjust state when a prop changes": it bails out and
  // re-renders before committing, so there's no extra effect/render cycle.
  const [renderedId, setRenderedId] = useState<string | null>(null);
  if (contestantId && contestantId !== renderedId) {
    setRenderedId(contestantId);
  }

  useEffect(() => {
    if (!contestantId) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [contestantId, onClose]);

  if (!renderedId || !activeSeason) return null;
  const isOpen = Boolean(contestantId);

  const c = contestants.find((x) => x.id === renderedId);
  if (!c) return null;

  const pts = contestantPoints(c.id, episodes, activeSeason);
  const elim = isEliminated(c.id, episodes);
  const place = finalistPlace(c.id, activeSeason);
  const team = draftPicks.find((p) => p.contestant_id === c.id)?.team;
  const teamName = team === "red" ? activeSeason.team_red_name : team === "blue" ? activeSeason.team_blue_name : null;

  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div className={`player-panel${isOpen ? " show" : ""}`} role="dialog" aria-modal="true" aria-label={`${c.name} details`}>
      <div className="player-overlay" onClick={onClose} />
      <div className="player-drawer">
        <div className="player-drawer-header">
          {/* eslint-disable-next-line @next/next/no-img-element -- generated data-URI avatar, next/image doesn't apply */}
          <img className="player-drawer-av" src={contestantAvatar(c.name, c.region)} alt="" />
          <div className="player-drawer-info">
            <div className="player-drawer-name">{c.name}</div>
            <div className="player-drawer-sub">
              {c.region}
              {teamName ? ` · ${teamName}` : ""}
            </div>
          </div>
          <div className="player-drawer-total">
            {pts > 0 ? "+" : ""}
            {pts} pts
          </div>
          <button className="player-drawer-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="player-drawer-body">
          {episodes.map((ep) => {
            const rows: { label: string; pts: number }[] = [];
            let epPts = 0;
            for (const ch of ep.challenges) {
              const r = ch.results.find((r) => r.contestantId === c.id);
              if (!r || (!r.indivEvent && !r.teamEvent)) continue;
              const p = eventPts(r, activeSeason.points);
              epPts += p;
              rows.push({ label: eventLabel(r, CHALLENGE_EVENTS, TEAM_EVENTS), pts: p });
            }
            if (rows.length === 0) return null;
            return (
              <div className="pd-episode" key={ep.id}>
                <div className="pd-ep-title">
                  Ep {ep.ep_number}: {ep.title} <span style={{ color: "var(--muted)", fontWeight: "normal" }}>{ep.ep_date}</span>
                </div>
                {rows.map((r, i) => (
                  <div className="pd-row" key={i}>
                    <span className="pd-row-label">{r.label}</span>
                    <span className={`pd-row-pts ${r.pts > 0 ? "pos" : r.pts < 0 ? "neg" : ""}`}>
                      {r.pts > 0 ? "+" : ""}
                      {r.pts}
                    </span>
                  </div>
                ))}
                <div className="pd-subtotal">
                  <span className="pd-subtotal-label">Episode total</span>
                  <span style={{ fontWeight: 700, color: epPts > 0 ? "var(--green)" : epPts < 0 ? "var(--red-light)" : "var(--muted)" }}>
                    {epPts > 0 ? "+" : ""}
                    {epPts}
                  </span>
                </div>
              </div>
            );
          })}

          {place && (
            <div className="pd-finale">
              <div className="pd-finale-title">Season Finale</div>
              <div className="pd-row">
                <span className="pd-row-label">
                  {medals[place - 1]} {["1st", "2nd", "3rd"][place - 1]} Place Bonus
                </span>
                <span className="pd-row-pts pos">+{activeSeason.finalist_bonuses[String(place) as "1" | "2" | "3"]}</span>
              </div>
            </div>
          )}

          {episodes.every((ep) => !ep.challenges.some((ch) => ch.results.some((r) => r.contestantId === c.id && (r.indivEvent || r.teamEvent)))) &&
            !place && <div className="pd-no-events">No events logged yet.</div>}

          {elim && !place && (
            <div style={{ marginTop: 12, padding: 8, background: "var(--red-dim)", borderRadius: 6, fontSize: "0.75rem", color: "var(--red-light)", textAlign: "center" }}>
              ⛔ Eliminated
            </div>
          )}
          {place && (
            <div style={{ marginTop: 12, padding: 8, background: "var(--surface2)", borderRadius: 6, fontSize: "0.75rem", color: "var(--gold)", textAlign: "center" }}>
              {medals[place - 1]} Season Finalist
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
