"use client";

import { useState } from "react";
import { useSeason } from "@/lib/season-context";
import { contestantPoints, finalistPlace, isEliminated, teamRoster, teamTotal } from "@/lib/scoring";
import { contestantAvatar } from "@/lib/avatar";
import NoActiveSeason from "@/components/NoActiveSeason";
import PlayerDrawer from "@/components/PlayerDrawer";
import PageLoading from "@/components/PageLoading";

const FIN_BADGE = { 1: "fin-1", 2: "fin-2", 3: "fin-3" } as const;
const FIN_LABEL = { 1: "🥇 1st", 2: "🥈 2nd", 3: "🥉 3rd" } as const;

export default function ScoreboardPage() {
  const { loading, activeSeason, contestants, draftPicks, episodes } = useSeason();
  const [openPlayer, setOpenPlayer] = useState<string | null>(null);

  if (loading) return <PageLoading />;
  if (!activeSeason) return <NoActiveSeason />;

  const redPts = teamTotal("red", draftPicks, contestants, episodes, activeSeason);
  const bluePts = teamTotal("blue", draftPicks, contestants, episodes, activeSeason);

  function renderRoster(team: "red" | "blue") {
    const roster = teamRoster(team, draftPicks, contestants)
      .map((c) => ({
        c,
        pts: contestantPoints(c.id, episodes, activeSeason!),
        elim: isEliminated(c.id, episodes),
        place: finalistPlace(c.id, activeSeason!),
      }))
      .sort((a, b) => b.pts - a.pts);

    return (
      <table className="roster-table">
        <thead>
          <tr>
            <th></th>
            <th>Name</th>
            <th>Pts</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {roster.map(({ c, pts, elim, place }) => (
            <tr key={c.id} className={elim && !place ? "eliminated-row" : ""} onClick={() => setOpenPlayer(c.id)}>
              <td>
                {/* eslint-disable-next-line @next/next/no-img-element -- generated data-URI avatar */}
                <img className="r-av" src={contestantAvatar(c.name, c.region)} alt="" />
              </td>
              <td>{c.name}</td>
              <td className={pts > 0 ? "pts-pos" : pts < 0 ? "pts-neg" : "pts-zero"}>
                {pts > 0 ? "+" : ""}
                {pts}
              </td>
              <td>
                {place ? (
                  <span className={`fin-badge ${FIN_BADGE[place]}`}>{FIN_LABEL[place]}</span>
                ) : elim ? (
                  <span className="elim-badge">OUT</span>
                ) : (
                  "-"
                )}
              </td>
            </tr>
          ))}
          {roster.length === 0 && (
            <tr>
              <td colSpan={4} className="empty-state">
                No one drafted yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    );
  }

  return (
    <div>
      <h1 className="page-heading">Scoreboard</h1>
      <div className="score-totals">
        <div className="score-card red">
          <div>
            <div className="sc-label">Manager</div>
            <div className="sc-name">{activeSeason.team_red_name}</div>
          </div>
          <div className="sc-pts">
            {redPts > 0 ? "+" : ""}
            {redPts}
          </div>
        </div>
        <div className="score-card blue">
          <div>
            <div className="sc-label">Manager</div>
            <div className="sc-name">{activeSeason.team_blue_name}</div>
          </div>
          <div className="sc-pts">
            {bluePts > 0 ? "+" : ""}
            {bluePts}
          </div>
        </div>
      </div>
      <div className="rosters-grid">
        <div className="roster-wrap">
          <div className="roster-title">{activeSeason.team_red_name}&apos;s Roster</div>
          <div className="roster-scroll">{renderRoster("red")}</div>
        </div>
        <div className="roster-wrap">
          <div className="roster-title">{activeSeason.team_blue_name}&apos;s Roster</div>
          <div className="roster-scroll">{renderRoster("blue")}</div>
        </div>
      </div>
      <PlayerDrawer contestantId={openPlayer} onClose={() => setOpenPlayer(null)} />
    </div>
  );
}
