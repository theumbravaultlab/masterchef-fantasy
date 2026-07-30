"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useSeason } from "@/lib/season-context";
import * as api from "@/lib/api";
import { CHALLENGE_EVENTS, Challenge, ChallengeResult, IndivEvent, TEAM_EVENTS, TeamEvent } from "@/lib/types";
import { contestantAvatar } from "@/lib/avatar";
import { isEliminated, teamRoster } from "@/lib/scoring";
import NoActiveSeason from "@/components/NoActiveSeason";
import PageLoading from "@/components/PageLoading";
import { Contestant } from "@/lib/types";

function LogPageInner() {
  const { loading, activeSeason, contestants, draftPicks, episodes, refreshSeason, toast } = useSeason();
  const searchParams = useSearchParams();
  const router = useRouter();
  const editId = searchParams.get("editId");
  const initializedFor = useRef<string | null>(null);

  const [epNumber, setEpNumber] = useState("");
  const [epTitle, setEpTitle] = useState("");
  const [challenges, setChallenges] = useState<Challenge[]>([{ type: "individual", results: [] }]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const key = editId ?? "__new__";
    if (initializedFor.current === key) return;
    if (editId && loading) return; // wait for episodes to load before looking one up

    if (editId) {
      const ep = episodes.find((e) => e.id === editId);
      if (!ep) return; // episode not loaded yet (or invalid id) — try again next render
      initializedFor.current = key;
      // Guarded to run exactly once per editId (see initializedFor above) —
      // this is a one-time form init from loaded data, not a render loop.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEpNumber(String(ep.ep_number));
      setEpTitle(ep.title);
      setChallenges(ep.challenges.map((ch) => ({ type: ch.type, results: ch.results.map((r) => ({ ...r })) })));
      return;
    }

    initializedFor.current = key;
    setEpNumber("");
    setEpTitle("");
    setChallenges([{ type: "individual", results: [] }]);
  }, [editId, episodes, loading]);

  if (loading) return <PageLoading />;
  if (!activeSeason) return <NoActiveSeason />;

  // Eligibility for THIS episode's form should reflect who was still in
  // the competition as of this point in the season — not who's eliminated
  // by the time you happen to be editing. So only elimination events from
  // episodes with a strictly earlier episode number count against
  // eligibility here. This fixes two related cases: (1) editing the very
  // episode someone was eliminated in — their own elimination event no
  // longer hides them from that episode's form — and (2) editing an older
  // episode after later ones already eliminated other people — those
  // later eliminations no longer incorrectly hide those people from the
  // older episode's form. Episodes sharing the same episode number as this
  // one (including this one) never count against each other.
  const epNumForEligibility = parseInt(epNumber, 10);
  const episodesForEligibility = Number.isFinite(epNumForEligibility)
    ? episodes.filter((e) => e.ep_number < epNumForEligibility)
    : episodes.filter((e) => e.id !== editId);

  const roster = activeSeason.draft_complete
    ? [...teamRoster("red", draftPicks, contestants), ...teamRoster("blue", draftPicks, contestants)]
    : contestants;
  const eligible = roster.filter((c) => !isEliminated(c.id, episodesForEligibility));
  const eligibleRed = activeSeason.draft_complete
    ? teamRoster("red", draftPicks, contestants).filter((c) => !isEliminated(c.id, episodesForEligibility))
    : [];
  const eligibleBlue = activeSeason.draft_complete
    ? teamRoster("blue", draftPicks, contestants).filter((c) => !isEliminated(c.id, episodesForEligibility))
    : [];

  function getResult(chIdx: number, contestantId: string): ChallengeResult {
    return challenges[chIdx].results.find((r) => r.contestantId === contestantId) ?? { contestantId };
  }

  function renderRow(ch: Challenge, chIdx: number, c: Contestant) {
    const r = getResult(chIdx, c.id);
    const isSet = Boolean(r.indivEvent) || Boolean(r.teamEvent);
    return (
      <div className={`c-row${isSet ? " c-row-set" : ""}`} key={c.id}>
        <div className="cn">
          {/* eslint-disable-next-line @next/next/no-img-element -- generated data-URI avatar */}
          <img className="c-av" src={contestantAvatar(c.name, c.region)} alt="" />
          {c.name}
        </div>
        {ch.type === "team" ? (
          <select value={r.teamEvent ?? ""} onChange={(e) => setResult(chIdx, c.id, "teamEvent", e.target.value)}>
            {TEAM_EVENTS.map((e) => (
              <option key={e.value} value={e.value}>
                {e.label}
              </option>
            ))}
          </select>
        ) : (
          <select value={r.indivEvent ?? ""} onChange={(e) => setResult(chIdx, c.id, "indivEvent", e.target.value)}>
            {CHALLENGE_EVENTS.map((e) => (
              <option key={e.value} value={e.value}>
                {e.label}
              </option>
            ))}
          </select>
        )}
      </div>
    );
  }

  function setResult(chIdx: number, contestantId: string, field: "indivEvent" | "teamEvent", value: string) {
    setChallenges((prev) => {
      const next = prev.map((ch, i) => (i === chIdx ? { ...ch, results: ch.results.map((r) => ({ ...r })) } : ch));
      const ch = next[chIdx];
      let r = ch.results.find((r) => r.contestantId === contestantId);
      if (!r) {
        r = { contestantId };
        ch.results.push(r);
      }
      if (field === "indivEvent") r.indivEvent = value as IndivEvent;
      else r.teamEvent = value as TeamEvent;
      return next;
    });
  }

  function setChallengeType(chIdx: number, type: "individual" | "team") {
    setChallenges((prev) => prev.map((ch, i) => (i === chIdx ? { type, results: [] } : ch)));
  }

  function addChallenge() {
    setChallenges((prev) => [...prev, { type: "individual", results: [] }]);
  }

  function removeChallenge(chIdx: number) {
    setChallenges((prev) => prev.filter((_, i) => i !== chIdx));
  }

  async function saveEpisode() {
    if (!activeSeason) return;
    const num = parseInt(epNumber, 10);
    if (!num) {
      toast("Enter an episode number", true);
      return;
    }
    const title = epTitle.trim() || `Episode ${num}`;
    const cleaned: Challenge[] = challenges.map((ch) => ({
      type: ch.type,
      results: ch.results.filter((r) => r.indivEvent || r.teamEvent),
    }));
    setBusy(true);
    try {
      if (editId) {
        await api.updateEpisode(editId, num, title, cleaned);
        toast("Episode updated!");
        router.push("/log");
      } else {
        await api.saveEpisode(activeSeason.id, num, title, cleaned);
        toast("Episode saved!");
        setEpNumber("");
        setEpTitle("");
        setChallenges([{ type: "individual", results: [] }]);
      }
      await refreshSeason();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to save episode", true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="page-heading">Log Episode</h1>
      <div className="log-meta">
        <div className="log-field">
          <label>Episode Number</label>
          <input type="number" min={1} placeholder="e.g. 5" value={epNumber} onChange={(e) => setEpNumber(e.target.value)} />
        </div>
        <div className="log-field">
          <label>Episode Title (optional)</label>
          <input type="text" placeholder="e.g. Mystery Box Madness" value={epTitle} onChange={(e) => setEpTitle(e.target.value)} />
        </div>
      </div>

      <div>
        {roster.length === 0 && (
          <div className="empty-state">
            No contestants yet — add some in Settings, or complete the draft first.
            <br />
            <Link href="/settings" className="btn btn-gold">
              Go to Settings
            </Link>
          </div>
        )}
        {challenges.map((ch, ci) => (
          <div className="challenge-block" key={ci}>
            <h4>
              Challenge {ci + 1}
              {challenges.length > 1 && (
                <button className="btn btn-muted" style={{ padding: "3px 8px", fontSize: "0.68rem" }} onClick={() => removeChallenge(ci)}>
                  Remove
                </button>
              )}
            </h4>
            <div className="ch-type-row">
              Type:
              <select value={ch.type} onChange={(e) => setChallengeType(ci, e.target.value as "individual" | "team")}>
                <option value="individual">Individual</option>
                <option value="team">Team</option>
              </select>
            </div>
            {activeSeason.draft_complete ? (
              <>
                {eligibleRed.length > 0 && (
                  <>
                    <div className="roster-team-label red">{activeSeason.team_red_name}</div>
                    <div className="contestant-grid">{eligibleRed.map((c) => renderRow(ch, ci, c))}</div>
                  </>
                )}
                {eligibleBlue.length > 0 && (
                  <>
                    <div className="roster-team-label blue">{activeSeason.team_blue_name}</div>
                    <div className="contestant-grid">{eligibleBlue.map((c) => renderRow(ch, ci, c))}</div>
                  </>
                )}
              </>
            ) : (
              <div className="contestant-grid">{eligible.map((c) => renderRow(ch, ci, c))}</div>
            )}
          </div>
        ))}
      </div>

      <div className="log-actions">
        <button className="btn btn-muted" onClick={addChallenge}>
          + Add Challenge
        </button>
        <button className="btn btn-gold" onClick={saveEpisode} disabled={busy}>
          {editId ? "Update Episode" : "Save Episode"}
        </button>
        {editId && (
          <button className="btn btn-muted" onClick={() => router.push("/log")}>
            ✕ Cancel Edit
          </button>
        )}
      </div>
    </div>
  );
}

export default function LogPage() {
  return (
    <Suspense fallback={null}>
      <LogPageInner />
    </Suspense>
  );
}
