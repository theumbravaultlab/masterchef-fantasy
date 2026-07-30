"use client";

import { useState } from "react";
import { useSeason } from "@/lib/season-context";
import * as api from "@/lib/api";
import { draftTurn, teamRoster } from "@/lib/scoring";
import { contestantAvatar, regionClass, regionPillStyle } from "@/lib/avatar";
import NoActiveSeason from "@/components/NoActiveSeason";
import PageLoading from "@/components/PageLoading";
import Link from "next/link";

export default function DraftPage() {
  const { loading, activeSeason, contestants, draftPicks, refreshSeason, toast } = useSeason();
  const [busy, setBusy] = useState(false);

  if (loading) return <PageLoading />;
  if (!activeSeason) return <NoActiveSeason />;

  const poolSize = contestants.length;
  const draftedIds = new Set(draftPicks.map((p) => p.contestant_id));
  const allDrafted = poolSize > 0 && draftedIds.size === poolSize;
  const turn = activeSeason.draft_complete ? null : draftTurn(draftPicks, poolSize);
  const complete = activeSeason.draft_complete;

  async function handlePick(contestantId: string) {
    if (!activeSeason || !turn || busy) return;
    setBusy(true);
    try {
      await api.draftPick(activeSeason.id, contestantId, turn, draftPicks.length + 1);
      await refreshSeason();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to draft pick", true);
    } finally {
      setBusy(false);
    }
  }

  async function handleUndo() {
    if (!activeSeason || draftPicks.length === 0 || busy) return;
    setBusy(true);
    try {
      await api.undoLastPick(activeSeason.id);
      if (activeSeason.draft_complete) await api.unlockDraft(activeSeason.id);
      await refreshSeason();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to undo pick", true);
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    if (!activeSeason) return;
    if (!confirm("Reset the entire draft? This clears all picks for this season.")) return;
    setBusy(true);
    try {
      await api.resetDraft(activeSeason.id);
      await refreshSeason();
      toast("Draft reset!");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to reset draft", true);
    } finally {
      setBusy(false);
    }
  }

  async function handleLock() {
    if (!activeSeason) return;
    setBusy(true);
    try {
      await api.lockDraft(activeSeason.id);
      await refreshSeason();
      toast("Draft locked! Good luck!");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to lock draft", true);
    } finally {
      setBusy(false);
    }
  }

  async function handleUnlock() {
    if (!activeSeason) return;
    setBusy(true);
    try {
      await api.unlockDraft(activeSeason.id);
      await refreshSeason();
      toast("Draft unlocked.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to unlock draft", true);
    } finally {
      setBusy(false);
    }
  }

  const redPicks = teamRoster("red", draftPicks, contestants);
  const bluePicks = teamRoster("blue", draftPicks, contestants);
  const available = contestants.filter((c) => !draftedIds.has(c.id));

  return (
    <div>
      <h1 className="page-heading">Draft</h1>
      {complete && (
        <div className="draft-banner">
          <span>✓ Draft Complete — Good luck, managers!</span>
          <button className="btn btn-muted" style={{ padding: "4px 12px", fontSize: "0.72rem" }} onClick={handleUnlock} disabled={busy}>
            🔓 Unlock Draft
          </button>
        </div>
      )}
      {poolSize === 0 && (
        <div className="empty-state">
          No contestants yet for this season.
          <br />
          <Link href="/settings" className="btn btn-gold">
            + Add Contestants in Settings
          </Link>
        </div>
      )}
      {poolSize > 0 && (
        <div className="draft-layout">
          <div className={`team-panel red${turn === "red" ? " active-turn" : ""}`}>
            <h3>
              {turn === "red" && <span className="turn-dot" aria-hidden="true" />}
              {activeSeason.team_red_name}&apos;s Team
            </h3>
            <ul className="pick-list">
              {redPicks.map((c, i) => (
                <li key={c.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- generated data-URI avatar */}
                  <img className="pick-av" src={contestantAvatar(c.name, c.region)} alt="" />
                  <span className="pick-name-text">{c.name}</span>
                  <span className="pick-num">#{i + 1}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="draft-center">
            <div>
              <div className="turn-bar">
                {complete ? null : turn === "red" ? (
                  <>
                    Pick {draftPicks.length + 1} — <span className="turn-red">{activeSeason.team_red_name}&apos;s turn</span>
                  </>
                ) : turn === "blue" ? (
                  <>
                    Pick {draftPicks.length + 1} — <span className="turn-blue">{activeSeason.team_blue_name}&apos;s turn</span>
                  </>
                ) : allDrafted ? (
                  <span style={{ color: "var(--gold)" }}>All contestants drafted — lock the draft to finalize</span>
                ) : null}
              </div>
              <div className="draft-controls">
                <button className="btn btn-muted" onClick={handleUndo} disabled={busy || draftPicks.length === 0}>
                  ↩ Undo
                </button>
                <button className="btn btn-red" onClick={handleReset} disabled={busy || draftPicks.length === 0}>
                  Reset Draft
                </button>
                {!complete && draftPicks.length > 0 && (
                  <button className="btn btn-gold" onClick={handleLock} disabled={busy}>
                    🔒 Lock Draft
                  </button>
                )}
              </div>
            </div>
            <div className="pool-wrap">
              <div className="pool-grid">
                {available.map((c) => (
                  <div
                    key={c.id}
                    className={`pool-card${complete ? " drafted" : ""}`}
                    role="button"
                    tabIndex={complete ? -1 : 0}
                    aria-label={`Draft ${c.name}`}
                    onClick={() => !complete && handlePick(c.id)}
                    onKeyDown={(e) => {
                      if (!complete && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        handlePick(c.id);
                      }
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- generated data-URI avatar */}
                    <img className="pool-av" src={contestantAvatar(c.name, c.region)} alt={c.name} />
                    <div className="pool-name">{c.name}</div>
                    <span className={`region-pill ${regionClass(c.region)}`} style={regionPillStyle(c.region)}>
                      {c.region}
                    </span>
                  </div>
                ))}
                {available.length === 0 && <div className="empty-state">All contestants drafted.</div>}
              </div>
            </div>
          </div>

          <div className={`team-panel blue${turn === "blue" ? " active-turn" : ""}`}>
            <h3>
              {turn === "blue" && <span className="turn-dot" aria-hidden="true" />}
              {activeSeason.team_blue_name}&apos;s Team
            </h3>
            <ul className="pick-list">
              {bluePicks.map((c, i) => (
                <li key={c.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- generated data-URI avatar */}
                  <img className="pick-av" src={contestantAvatar(c.name, c.region)} alt="" />
                  <span className="pick-name-text">{c.name}</span>
                  <span className="pick-num">#{i + 1}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
