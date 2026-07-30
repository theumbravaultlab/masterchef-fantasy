"use client";

import { useState } from "react";
import { useSeason } from "@/lib/season-context";
import * as api from "@/lib/api";
import { Contestant, DEFAULT_POINTS, POINT_KEYS, PointsConfig, REGIONS, Season } from "@/lib/types";
import PageLoading from "@/components/PageLoading";
import { regionPillStyle } from "@/lib/avatar";

export default function SettingsPage() {
  const { loading, seasons, activeSeason, contestants, switchSeason, refreshAll, refreshSeason, toast } = useSeason();

  // ── new season form ──
  const [newName, setNewName] = useState("");
  const [newSubtitle, setNewSubtitle] = useState("");
  const [newBadge, setNewBadge] = useState("");
  const [newRed, setNewRed] = useState("Red Team");
  const [newBlue, setNewBlue] = useState("Blue Team");
  const [newMakeActive, setNewMakeActive] = useState(true);
  const [creatingSeason, setCreatingSeason] = useState(false);
  const [confirmDeleteSeason, setConfirmDeleteSeason] = useState<string | null>(null);

  if (loading) return <PageLoading />;

  async function handleCreateSeason() {
    if (!newName.trim()) {
      toast("Give the season a name", true);
      return;
    }
    setCreatingSeason(true);
    try {
      await api.createSeason({
        name: newName.trim(),
        subtitle: newSubtitle.trim(),
        badge: newBadge.trim(),
        team_red_name: newRed.trim() || "Red Team",
        team_blue_name: newBlue.trim() || "Blue Team",
        makeActive: newMakeActive,
      });
      await refreshAll();
      toast("Season created!");
      setNewName("");
      setNewSubtitle("");
      setNewBadge("");
      setNewRed("Red Team");
      setNewBlue("Blue Team");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to create season", true);
    } finally {
      setCreatingSeason(false);
    }
  }

  async function handleDeleteSeason(id: string) {
    try {
      await api.deleteSeason(id);
      await refreshAll();
      toast("Season deleted.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to delete season", true);
    } finally {
      setConfirmDeleteSeason(null);
    }
  }

  return (
    <div>
      <h1 className="page-heading">Settings</h1>
      <nav className="settings-jump-nav" aria-label="Settings sections">
        <a href="#seasons">Seasons</a>
        {activeSeason && (
          <>
            <a href="#team-names">Team Names</a>
            <a href="#contestants">Contestants</a>
            <a href="#points">Points</a>
            <a href="#finale">Finale</a>
            <a href="#danger">Danger Zone</a>
          </>
        )}
      </nav>
      {/* Seasons */}
      <div className="setting-section" id="seasons">
        <h2>Seasons</h2>
        {seasons.map((s) => (
          <div className="season-row" key={s.id}>
            <span className="sr-name">{s.name}</span>
            {s.is_active && <span className="sr-badge">CURRENT</span>}
            {!s.is_active && (
              <button className="btn btn-muted" style={{ padding: "4px 10px", fontSize: "0.68rem" }} onClick={() => switchSeason(s.id)}>
                Switch to this season
              </button>
            )}
            {confirmDeleteSeason === s.id ? (
              <>
                <span style={{ fontSize: "0.72rem", color: "var(--red-light)" }}>Delete permanently?</span>
                <button className="btn btn-red" style={{ padding: "4px 10px", fontSize: "0.68rem" }} onClick={() => handleDeleteSeason(s.id)}>
                  Yes, delete
                </button>
                <button className="btn btn-muted" style={{ padding: "4px 10px", fontSize: "0.68rem" }} onClick={() => setConfirmDeleteSeason(null)}>
                  Cancel
                </button>
              </>
            ) : (
              <button className="btn btn-red" style={{ padding: "4px 10px", fontSize: "0.68rem" }} onClick={() => setConfirmDeleteSeason(s.id)}>
                Delete
              </button>
            )}
          </div>
        ))}
        {seasons.length === 0 && <div className="empty-state">No seasons yet — create your first one below.</div>}

        <h2 style={{ marginTop: 14 }}>Add a New Season</h2>
        <div className="names-grid">
          <div className="name-field">
            <label>Season Name</label>
            <input type="text" placeholder="e.g. Season 17" value={newName} onChange={(e) => setNewName(e.target.value)} />
          </div>
          <div className="name-field">
            <label>Subtitle</label>
            <input type="text" placeholder="e.g. Battle of the Ages" value={newSubtitle} onChange={(e) => setNewSubtitle(e.target.value)} />
          </div>
          <div className="name-field">
            <label>Badge</label>
            <input type="text" placeholder="e.g. S17 • 2027" value={newBadge} onChange={(e) => setNewBadge(e.target.value)} />
          </div>
          <div className="name-field">
            <label style={{ color: "var(--red-light)" }}>Red Manager</label>
            <input type="text" value={newRed} onChange={(e) => setNewRed(e.target.value)} />
          </div>
          <div className="name-field">
            <label style={{ color: "var(--blue-light)" }}>Blue Manager</label>
            <input type="text" value={newBlue} onChange={(e) => setNewBlue(e.target.value)} />
          </div>
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, fontSize: "0.78rem", color: "var(--muted)" }}>
          <input type="checkbox" checked={newMakeActive} onChange={(e) => setNewMakeActive(e.target.checked)} style={{ width: "auto" }} />
          Make this the current season right away
        </label>
        <div className="btn-row">
          <button className="btn btn-gold" onClick={handleCreateSeason} disabled={creatingSeason}>
            + Create Season
          </button>
        </div>
      </div>

      {activeSeason && (
        <ActiveSeasonPanel
          key={activeSeason.id}
          season={activeSeason}
          contestants={contestants}
          refreshSeason={refreshSeason}
          toast={toast}
        />
      )}
    </div>
  );
}

function ActiveSeasonPanel({
  season,
  contestants,
  refreshSeason,
  toast,
}: {
  season: Season;
  contestants: Contestant[];
  refreshSeason: () => Promise<void>;
  toast: (msg: string, isErr?: boolean) => void;
}) {
  // ── team names ── (initialized once per season via the `key` remount above)
  const [redName, setRedName] = useState(season.team_red_name);
  const [blueName, setBlueName] = useState(season.team_blue_name);

  // ── points ──
  const [pointsForm, setPointsForm] = useState<PointsConfig>(season.points);

  // ── finale bonuses ──
  const [fin1, setFin1] = useState(season.finalist_bonuses["1"]);
  const [fin2, setFin2] = useState(season.finalist_bonuses["2"]);
  const [fin3, setFin3] = useState(season.finalist_bonuses["3"]);

  // ── contestants ──
  const [cName, setCName] = useState("");
  const [cRegion, setCRegion] = useState<string>(REGIONS[0]);
  const [bulkText, setBulkText] = useState("");
  const [editingContestant, setEditingContestant] = useState<{ id: string; name: string; region: string } | null>(null);

  // ── danger zone ──
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmFullReset, setConfirmFullReset] = useState(false);

  async function saveTeamNames() {
    try {
      await api.updateTeamNames(season.id, redName.trim() || "Red Team", blueName.trim() || "Blue Team");
      await refreshSeason();
      toast("Names saved!");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to save names", true);
    }
  }

  async function savePoints() {
    try {
      await api.updatePoints(season.id, pointsForm);
      await refreshSeason();
      toast("Settings saved!");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to save points", true);
    }
  }

  function resetPointsDefaults() {
    setPointsForm(DEFAULT_POINTS);
  }

  async function saveFinale() {
    try {
      await api.updateFinalistBonuses(season.id, { "1": fin1, "2": fin2, "3": fin3 });
      await refreshSeason();
      toast("Finale bonuses saved!");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to save bonuses", true);
    }
  }

  async function addContestant() {
    if (!cName.trim()) {
      toast("Enter a contestant name", true);
      return;
    }
    try {
      await api.addContestant(season.id, cName.trim(), cRegion, contestants.length);
      await refreshSeason();
      toast("Contestant added!");
      setCName("");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to add contestant", true);
    }
  }

  async function addBulkContestants() {
    const lines = bulkText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      toast("Paste at least one line: Name, Region", true);
      return;
    }
    const entries = lines.map((line) => {
      const idx = line.indexOf(",");
      const name = (idx === -1 ? line : line.slice(0, idx)).trim();
      const region = (idx === -1 ? "" : line.slice(idx + 1)).trim() || "Other";
      return { name, region };
    });
    try {
      await api.addContestantsBulk(season.id, entries, contestants.length);
      await refreshSeason();
      toast(`Added ${entries.length} contestants!`);
      setBulkText("");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to bulk-add contestants", true);
    }
  }

  async function saveContestantEdit() {
    if (!editingContestant) return;
    try {
      await api.updateContestant(editingContestant.id, { name: editingContestant.name.trim(), region: editingContestant.region });
      await refreshSeason();
      toast("Contestant updated!");
      setEditingContestant(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to update contestant", true);
    }
  }

  async function removeContestant(id: string) {
    if (!confirm("Remove this contestant? Any draft pick or logged results referencing them will be affected.")) return;
    try {
      await api.deleteContestant(id);
      await refreshSeason();
      toast("Contestant removed.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to remove contestant", true);
    }
  }

  async function handleClearHistory() {
    try {
      await api.clearEpisodeHistory(season.id);
      await refreshSeason();
      toast("Episode history cleared!");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to clear history", true);
    } finally {
      setConfirmClear(false);
    }
  }

  async function handleFullReset() {
    try {
      await api.fullResetSeason(season.id);
      await refreshSeason();
      toast("Season reset — episodes, draft and finalists cleared.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to reset season", true);
    } finally {
      setConfirmFullReset(false);
    }
  }

  return (
    <>
      {/* Team names */}
      <div className="setting-section" id="team-names">
        <h2>Team Names — {season.name}</h2>
        <div className="names-grid">
          <div className="name-field">
            <label style={{ color: "var(--red-light)" }}>Red Manager</label>
            <input type="text" value={redName} onChange={(e) => setRedName(e.target.value)} />
          </div>
          <div className="name-field">
            <label style={{ color: "var(--blue-light)" }}>Blue Manager</label>
            <input type="text" value={blueName} onChange={(e) => setBlueName(e.target.value)} />
          </div>
        </div>
        <div className="btn-row">
          <button className="btn btn-gold" onClick={saveTeamNames}>
            Save Names
          </button>
        </div>
      </div>

      {/* Contestants */}
      <div className="setting-section" id="contestants">
        <h2>Contestants — {season.name}</h2>
        {contestants.map((c) =>
          editingContestant?.id === c.id ? (
            <div className="contestant-edit-row" key={c.id}>
              <input
                type="text"
                style={{ flex: 1 }}
                value={editingContestant.name}
                onChange={(e) => setEditingContestant({ ...editingContestant, name: e.target.value })}
              />
              <select value={editingContestant.region} onChange={(e) => setEditingContestant({ ...editingContestant, region: e.target.value })}>
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <button className="btn btn-gold" style={{ padding: "4px 10px", fontSize: "0.68rem" }} onClick={saveContestantEdit}>
                Save
              </button>
              <button className="btn btn-muted" style={{ padding: "4px 10px", fontSize: "0.68rem" }} onClick={() => setEditingContestant(null)}>
                Cancel
              </button>
            </div>
          ) : (
            <div className="contestant-edit-row" key={c.id}>
              <span style={{ flex: 1, fontSize: "0.8rem" }}>{c.name}</span>
              <span className={`region-pill region-${c.region.replace(/\s+/g, "-")}`} style={regionPillStyle(c.region)}>
                {c.region}
              </span>
              <button
                className="btn btn-muted"
                style={{ padding: "4px 10px", fontSize: "0.68rem" }}
                onClick={() => setEditingContestant({ id: c.id, name: c.name, region: c.region })}
              >
                Edit
              </button>
              <button className="btn btn-red" style={{ padding: "4px 10px", fontSize: "0.68rem" }} onClick={() => removeContestant(c.id)}>
                Remove
              </button>
            </div>
          )
        )}
        {contestants.length === 0 && <div className="empty-state">No contestants yet.</div>}

        <div className="names-grid" style={{ marginTop: 10 }}>
          <div className="name-field">
            <label>Name</label>
            <input type="text" placeholder="e.g. Jamie Rivera" value={cName} onChange={(e) => setCName(e.target.value)} />
          </div>
          <div className="name-field">
            <label>Region</label>
            <select value={cRegion} onChange={(e) => setCRegion(e.target.value)}>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="btn-row">
          <button className="btn btn-gold" onClick={addContestant}>
            + Add Contestant
          </button>
        </div>

        <h2 style={{ marginTop: 14 }}>Bulk Add (paste a list)</h2>
        <div style={{ fontSize: "0.72rem", color: "var(--muted)", marginBottom: 6 }}>
          One per line: <code>Name, Region</code> — e.g. <code>Jamie Rivera, Americas</code>
        </div>
        <textarea
          rows={5}
          style={{ width: "100%", resize: "vertical" }}
          placeholder={"Jamie Rivera, Americas\nPriya Nair, Asia-Pacific"}
          value={bulkText}
          onChange={(e) => setBulkText(e.target.value)}
        />
        <div className="btn-row">
          <button className="btn btn-gold" onClick={addBulkContestants}>
            Add List
          </button>
        </div>
      </div>

      {/* Points */}
      <div className="setting-section" id="points">
        <h2>Point Values</h2>
        <div className="pts-grid">
          {POINT_KEYS.map((k) => (
            <div className="pt-item" key={k.key}>
              <label>{k.label}</label>
              <input
                type="number"
                value={pointsForm[k.key]}
                onChange={(e) => setPointsForm({ ...pointsForm, [k.key]: parseInt(e.target.value, 10) || 0 })}
              />
            </div>
          ))}
        </div>
        <div className="btn-row">
          <button className="btn btn-gold" onClick={savePoints}>
            Save
          </button>
          <button className="btn btn-muted" onClick={resetPointsDefaults}>
            Reset Defaults
          </button>
        </div>
      </div>

      {/* Finale bonuses */}
      <div className="setting-section" id="finale">
        <h2>Finale Bonuses</h2>
        <div className="finale-grid">
          <div className="pt-item">
            <label>1st Place</label>
            <input type="number" value={fin1} onChange={(e) => setFin1(parseInt(e.target.value, 10) || 0)} />
          </div>
          <div className="pt-item">
            <label>2nd Place</label>
            <input type="number" value={fin2} onChange={(e) => setFin2(parseInt(e.target.value, 10) || 0)} />
          </div>
          <div className="pt-item">
            <label>3rd Place</label>
            <input type="number" value={fin3} onChange={(e) => setFin3(parseInt(e.target.value, 10) || 0)} />
          </div>
        </div>
        <div className="btn-row">
          <button className="btn btn-gold" onClick={saveFinale}>
            Save Bonuses
          </button>
        </div>
      </div>

      {/* Danger zone */}
      <div className="setting-section danger" id="danger">
        <h2>Danger Zone — {season.name}</h2>
        <div className="danger-btns" style={{ flexWrap: "wrap" }}>
          <button className="btn btn-red" onClick={() => setConfirmClear(true)}>
            Clear Episode History
          </button>
          <button className="btn btn-red" onClick={() => setConfirmFullReset(true)}>
            Reset This Season
          </button>
        </div>
        {confirmClear && (
          <div className="reset-confirm show">
            Delete all logged episodes for {season.name}? The draft and settings stay intact.
            <div className="danger-btns">
              <button className="btn btn-red" onClick={handleClearHistory}>
                Yes, Clear History
              </button>
              <button className="btn btn-muted" onClick={() => setConfirmClear(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
        {confirmFullReset && (
          <div className="reset-confirm show">
            Reset {season.name} entirely — clears episodes, the draft, and finalists. Contestants and settings stay.
            <div className="danger-btns">
              <button className="btn btn-red" onClick={handleFullReset}>
                Yes, Reset Season
              </button>
              <button className="btn btn-muted" onClick={() => setConfirmFullReset(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
