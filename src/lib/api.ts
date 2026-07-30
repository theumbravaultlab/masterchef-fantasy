import { supabase } from "./supabase";
import { Challenge, Contestant, DraftPick, Episode, FinalistBonuses, Finalists, PointsConfig, Season, Team } from "./types";
import { DEFAULT_POINTS } from "./types";

// ── seasons ──────────────────────────────────────────────────────────────

export async function getSeasons(): Promise<Season[]> {
  const { data, error } = await supabase.from("seasons").select("*").order("created_at", { ascending: true });
  if (error) throw error;
  return data as Season[];
}

export async function getActiveSeason(): Promise<Season | null> {
  const { data, error } = await supabase.from("seasons").select("*").eq("is_active", true).maybeSingle();
  if (error) throw error;
  return data as Season | null;
}

export async function setActiveSeason(id: string): Promise<void> {
  const { error: e1 } = await supabase.from("seasons").update({ is_active: false }).eq("is_active", true);
  if (e1) throw e1;
  const { error: e2 } = await supabase.from("seasons").update({ is_active: true }).eq("id", id);
  if (e2) throw e2;
}

export async function createSeason(input: {
  name: string;
  subtitle?: string;
  badge?: string;
  team_red_name?: string;
  team_blue_name?: string;
  makeActive?: boolean;
}): Promise<Season> {
  if (input.makeActive) {
    const { error } = await supabase.from("seasons").update({ is_active: false }).eq("is_active", true);
    if (error) throw error;
  }
  const { data, error } = await supabase
    .from("seasons")
    .insert({
      name: input.name,
      subtitle: input.subtitle ?? "",
      badge: input.badge ?? "",
      team_red_name: input.team_red_name ?? "Red Team",
      team_blue_name: input.team_blue_name ?? "Blue Team",
      is_active: Boolean(input.makeActive),
      points: DEFAULT_POINTS,
      finalist_bonuses: { "1": 25, "2": 15, "3": 10 },
      finalists: { "1": null, "2": null, "3": null },
      draft_complete: false,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Season;
}

export async function updateSeason(id: string, patch: Partial<Season>): Promise<void> {
  const { error } = await supabase.from("seasons").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteSeason(id: string): Promise<void> {
  const { error } = await supabase.from("seasons").delete().eq("id", id);
  if (error) throw error;
}

export async function updateTeamNames(seasonId: string, red: string, blue: string): Promise<void> {
  await updateSeason(seasonId, { team_red_name: red, team_blue_name: blue });
}

export async function updatePoints(seasonId: string, points: PointsConfig): Promise<void> {
  await updateSeason(seasonId, { points });
}

export async function updateFinalistBonuses(seasonId: string, bonuses: FinalistBonuses): Promise<void> {
  await updateSeason(seasonId, { finalist_bonuses: bonuses });
}

export async function setFinalist(seasonId: string, finalists: Finalists): Promise<void> {
  await updateSeason(seasonId, { finalists });
}

// ── contestants ──────────────────────────────────────────────────────────

export async function getContestants(seasonId: string): Promise<Contestant[]> {
  const { data, error } = await supabase
    .from("contestants")
    .select("*")
    .eq("season_id", seasonId)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data as Contestant[];
}

export async function addContestant(seasonId: string, name: string, region: string, sortOrder: number): Promise<Contestant> {
  const { data, error } = await supabase
    .from("contestants")
    .insert({ season_id: seasonId, name, region, sort_order: sortOrder })
    .select("*")
    .single();
  if (error) throw error;
  return data as Contestant;
}

export async function addContestantsBulk(
  seasonId: string,
  entries: { name: string; region: string }[],
  startOrder: number
): Promise<Contestant[]> {
  const rows = entries.map((e, i) => ({ season_id: seasonId, name: e.name, region: e.region, sort_order: startOrder + i }));
  const { data, error } = await supabase.from("contestants").insert(rows).select("*");
  if (error) throw error;
  return data as Contestant[];
}

export async function updateContestant(id: string, patch: Partial<Pick<Contestant, "name" | "region">>): Promise<void> {
  const { error } = await supabase.from("contestants").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteContestant(id: string): Promise<void> {
  const { error } = await supabase.from("contestants").delete().eq("id", id);
  if (error) throw error;
}

// ── draft ────────────────────────────────────────────────────────────────

export async function getDraftPicks(seasonId: string): Promise<DraftPick[]> {
  const { data, error } = await supabase
    .from("draft_picks")
    .select("*")
    .eq("season_id", seasonId)
    .order("pick_order", { ascending: true });
  if (error) throw error;
  return data as DraftPick[];
}

export async function draftPick(seasonId: string, contestantId: string, team: Team, pickOrder: number): Promise<void> {
  const { error } = await supabase
    .from("draft_picks")
    .insert({ season_id: seasonId, contestant_id: contestantId, team, pick_order: pickOrder });
  if (error) throw error;
}

export async function undoLastPick(seasonId: string): Promise<void> {
  const { data, error } = await supabase
    .from("draft_picks")
    .select("id, pick_order")
    .eq("season_id", seasonId)
    .order("pick_order", { ascending: false })
    .limit(1);
  if (error) throw error;
  if (!data || data.length === 0) return;
  const { error: delErr } = await supabase.from("draft_picks").delete().eq("id", data[0].id);
  if (delErr) throw delErr;
}

export async function resetDraft(seasonId: string): Promise<void> {
  const { error: delErr } = await supabase.from("draft_picks").delete().eq("season_id", seasonId);
  if (delErr) throw delErr;
  await updateSeason(seasonId, { draft_complete: false });
}

export async function lockDraft(seasonId: string): Promise<void> {
  await updateSeason(seasonId, { draft_complete: true });
}

export async function unlockDraft(seasonId: string): Promise<void> {
  await updateSeason(seasonId, { draft_complete: false });
}

// ── episodes ─────────────────────────────────────────────────────────────

export async function getEpisodes(seasonId: string): Promise<Episode[]> {
  const { data, error } = await supabase
    .from("episodes")
    .select("*")
    .eq("season_id", seasonId)
    .order("ep_number", { ascending: true });
  if (error) throw error;
  return (data as (Omit<Episode, "ep_date"> & { ep_date: string })[]).map((e) => ({ ...e }));
}

export async function saveEpisode(
  seasonId: string,
  epNumber: number,
  title: string,
  challenges: Challenge[]
): Promise<Episode> {
  const { data, error } = await supabase
    .from("episodes")
    .insert({ season_id: seasonId, ep_number: epNumber, title, challenges })
    .select("*")
    .single();
  if (error) throw error;
  return data as Episode;
}

export async function updateEpisode(id: string, epNumber: number, title: string, challenges: Challenge[]): Promise<void> {
  const { error } = await supabase.from("episodes").update({ ep_number: epNumber, title, challenges }).eq("id", id);
  if (error) throw error;
}

export async function deleteEpisode(id: string): Promise<void> {
  const { error } = await supabase.from("episodes").delete().eq("id", id);
  if (error) throw error;
}

export async function clearEpisodeHistory(seasonId: string): Promise<void> {
  const { error } = await supabase.from("episodes").delete().eq("season_id", seasonId);
  if (error) throw error;
}

export async function fullResetSeason(seasonId: string): Promise<void> {
  const { error: e1 } = await supabase.from("episodes").delete().eq("season_id", seasonId);
  if (e1) throw e1;
  const { error: e2 } = await supabase.from("draft_picks").delete().eq("season_id", seasonId);
  if (e2) throw e2;
  const { error: e3 } = await supabase
    .from("seasons")
    .update({
      draft_complete: false,
      finalists: { "1": null, "2": null, "3": null },
    })
    .eq("id", seasonId);
  if (e3) throw e3;
}
