"use client";

import { useSeason } from "@/lib/season-context";
import * as api from "@/lib/api";
import { contestantAvatar } from "@/lib/avatar";
import { teamRoster } from "@/lib/scoring";
import NoActiveSeason from "@/components/NoActiveSeason";
import PageLoading from "@/components/PageLoading";

const PLACES = [1, 2, 3] as const;
const MEDALS = { 1: "🥇", 2: "🥈", 3: "🥉" } as const;
const LABELS = { 1: "1st Place", 2: "2nd Place", 3: "3rd Place" } as const;

export default function FinalsPage() {
  const { loading, activeSeason, contestants, draftPicks, refreshSeason, toast } = useSeason();

  if (loading) return <PageLoading />;
  if (!activeSeason) return <NoActiveSeason />;

  async function setFinalist(place: 1 | 2 | 3, contestantId: string) {
    if (!activeSeason) return;
    const next = { ...activeSeason.finalists, [String(place)]: contestantId || null };
    try {
      await api.setFinalist(activeSeason.id, next);
      await refreshSeason();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to set finalist", true);
    }
  }

  const byId = (id: string | null) => (id ? contestants.find((c) => c.id === id) : null);

  const impact = (team: "red" | "blue") => {
    const roster = teamRoster(team, draftPicks, contestants);
    const lines = PLACES.map((p) => {
      const id = activeSeason.finalists[String(p) as "1" | "2" | "3"];
      if (!id) return null;
      const c = roster.find((x) => x.id === id);
      if (!c) return null;
      return (
        <li key={p}>
          {MEDALS[p]} {c.name}: +{activeSeason.finalist_bonuses[String(p) as "1" | "2" | "3"]} pts
        </li>
      );
    }).filter(Boolean);
    return lines.length > 0 ? <ul>{lines}</ul> : <p style={{ color: "var(--muted)", fontSize: "0.8rem" }}>No finalists on this roster.</p>;
  };

  return (
    <div>
      <h1 className="page-heading">Finals</h1>
      <div className="finals-intro">Assign the top 3 finishers. Bonuses roll up to team scores.</div>
      <div className="podium-row">
        {PLACES.map((place) => {
          const chosen = activeSeason.finalists[String(place) as "1" | "2" | "3"];
          const chosenContestant = byId(chosen);
          const others = new Set(PLACES.filter((p) => p !== place).map((p) => activeSeason.finalists[String(p) as "1" | "2" | "3"]).filter(Boolean));
          return (
            <div className={`podium-slot p${place}`} key={place}>
              <div className="podium-medal">{MEDALS[place]}</div>
              <div className="podium-lbl">{LABELS[place]}</div>
              <div className="podium-bonus-lbl">+{activeSeason.finalist_bonuses[String(place) as "1" | "2" | "3"]} pts</div>
              {chosenContestant && (
                // eslint-disable-next-line @next/next/no-img-element -- generated data-URI avatar
                <img className="podium-photo" src={contestantAvatar(chosenContestant.name, chosenContestant.region)} alt="" />
              )}
              <select className="podium-select" value={chosen ?? ""} onChange={(e) => setFinalist(place, e.target.value)}>
                <option value="">— select —</option>
                {contestants
                  .filter((c) => !others.has(c.id))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
          );
        })}
      </div>
      <div className="finals-impact">
        <div className="impact-card" style={{ borderColor: "var(--red)" }}>
          <h3 style={{ color: "var(--red-light)" }}>{activeSeason.team_red_name}&apos;s Bonuses</h3>
          {impact("red")}
        </div>
        <div className="impact-card" style={{ borderColor: "var(--blue-light)" }}>
          <h3 style={{ color: "var(--blue-light)" }}>{activeSeason.team_blue_name}&apos;s Bonuses</h3>
          {impact("blue")}
        </div>
      </div>
    </div>
  );
}
