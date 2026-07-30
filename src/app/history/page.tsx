"use client";

import { useState } from "react";
import Link from "next/link";
import { useSeason } from "@/lib/season-context";
import * as api from "@/lib/api";
import { CHALLENGE_EVENTS, TEAM_EVENTS } from "@/lib/types";
import NoActiveSeason from "@/components/NoActiveSeason";
import PageLoading from "@/components/PageLoading";

export default function HistoryPage() {
  const { loading, activeSeason, contestants, episodes, refreshSeason, toast } = useSeason();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  if (loading) return <PageLoading />;
  if (!activeSeason) return <NoActiveSeason />;

  const nameOf = (id: string) => contestants.find((c) => c.id === id)?.name ?? "Unknown";

  async function handleDelete(id: string) {
    try {
      await api.deleteEpisode(id);
      await refreshSeason();
      toast("Episode deleted.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to delete episode", true);
    } finally {
      setConfirmingId(null);
    }
  }

  const ordered = [...episodes].reverse();

  return (
    <div>
      <h1 className="page-heading">History</h1>
      {ordered.length === 0 && (
        <div className="empty-state">
          No episodes logged yet.
          <br />
          <Link href="/log" className="btn btn-gold">
            + Log your first episode
          </Link>
        </div>
      )}
      {ordered.map((ep) => (
        <div className="ep-entry" key={ep.id}>
          <div className="ep-header">
            <strong>
              Ep {ep.ep_number}: {ep.title}
            </strong>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span className="ep-date">{ep.ep_date}</span>
              <Link href={`/log?editId=${ep.id}`} className="btn btn-muted" style={{ padding: "3px 8px", fontSize: "0.68rem" }}>
                Edit
              </Link>
              <button className="btn btn-red" style={{ padding: "3px 8px", fontSize: "0.68rem" }} onClick={() => setConfirmingId(ep.id)}>
                Delete
              </button>
            </div>
          </div>
          <div className="ep-summary">
            <ul>
              {ep.challenges.map((ch, ci) => {
                const evs = ch.results.filter((r) => r.indivEvent || r.teamEvent);
                if (evs.length === 0) return <li key={ci}>Challenge {ci + 1}: no events</li>;
                return (
                  <li key={ci}>
                    <strong style={{ color: "var(--accent)" }}>
                      Ch{ci + 1} ({ch.type}):
                    </strong>{" "}
                    {evs
                      .map((r) => {
                        const iL = CHALLENGE_EVENTS.find((e) => e.value === r.indivEvent)?.label ?? "";
                        const tL = ch.type === "team" ? TEAM_EVENTS.find((e) => e.value === r.teamEvent)?.label ?? "" : "";
                        return `${nameOf(r.contestantId)}: ${[iL, tL].filter(Boolean).join(" | ")}`;
                      })
                      .join(" · ")}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className={`ep-confirm${confirmingId === ep.id ? " show" : ""}`}>
            <span>Delete this episode?</span>
            <button className="btn btn-red" style={{ padding: "3px 10px", fontSize: "0.72rem" }} onClick={() => handleDelete(ep.id)}>
              Yes, Delete
            </button>
            <button className="btn btn-muted" style={{ padding: "3px 10px", fontSize: "0.72rem" }} onClick={() => setConfirmingId(null)}>
              Cancel
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
