"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as api from "./api";
import { Contestant, DraftPick, Episode, Season } from "./types";

interface SeasonContextValue {
  loading: boolean;
  error: string | null;
  seasons: Season[];
  activeSeason: Season | null;
  contestants: Contestant[];
  draftPicks: DraftPick[];
  episodes: Episode[];
  switchSeason: (id: string) => Promise<void>;
  refreshSeason: () => Promise<void>;
  refreshAll: () => Promise<void>;
  toast: (msg: string, isErr?: boolean) => void;
  toastMsg: { text: string; isErr: boolean } | null;
}

const SeasonContext = createContext<SeasonContextValue | null>(null);

export function SeasonProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [activeSeason, setActiveSeason] = useState<Season | null>(null);
  const [contestants, setContestants] = useState<Contestant[]>([]);
  const [draftPicks, setDraftPicks] = useState<DraftPick[]>([]);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [toastMsg, setToastMsg] = useState<{ text: string; isErr: boolean } | null>(null);

  const toast = useCallback((text: string, isErr = false) => {
    setToastMsg({ text, isErr });
    setTimeout(() => setToastMsg(null), 2500);
  }, []);

  const loadSeasonData = useCallback(async (season: Season | null) => {
    if (!season) {
      setContestants([]);
      setDraftPicks([]);
      setEpisodes([]);
      return;
    }
    const [c, d, e] = await Promise.all([
      api.getContestants(season.id),
      api.getDraftPicks(season.id),
      api.getEpisodes(season.id),
    ]);
    setContestants(c);
    setDraftPicks(d);
    setEpisodes(e);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const all = await api.getSeasons();
      setError(null);
      setSeasons(all);
      const active = all.find((s) => s.is_active) ?? all[0] ?? null;
      setActiveSeason(active);
      await loadSeasonData(active);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [loadSeasonData]);

  const refreshSeason = useCallback(async () => {
    if (!activeSeason) return;
    try {
      setError(null);
      const all = await api.getSeasons();
      setSeasons(all);
      const fresh = all.find((s) => s.id === activeSeason.id) ?? null;
      setActiveSeason(fresh);
      await loadSeasonData(fresh);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [activeSeason, loadSeasonData]);

  const switchSeason = useCallback(
    async (id: string) => {
      try {
        setError(null);
        await api.setActiveSeason(id);
        await refreshAll();
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    },
    [refreshAll]
  );

  useEffect(() => {
    // Initial data fetch on mount — refreshAll's setState calls all happen
    // after its internal `await`s, so this doesn't cascade synchronously;
    // the rule can't see across that async boundary.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SeasonContext.Provider
      value={{
        loading,
        error,
        seasons,
        activeSeason,
        contestants,
        draftPicks,
        episodes,
        switchSeason,
        refreshSeason,
        refreshAll,
        toast,
        toastMsg,
      }}
    >
      {children}
    </SeasonContext.Provider>
  );
}

export function useSeason() {
  const ctx = useContext(SeasonContext);
  if (!ctx) throw new Error("useSeason must be used within SeasonProvider");
  return ctx;
}
