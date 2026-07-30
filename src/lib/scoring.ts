import { Contestant, DraftPick, Episode, PointsConfig, Season, Team } from "./types";

function eventPts(r: { indivEvent?: string; teamEvent?: string }, P: PointsConfig): number {
  switch (r.indivEvent) {
    case "wonChallenge":
      return P.wonChallenge;
    case "wonChallenge+top":
      return P.wonChallenge + P.top3;
    case "top3":
      return P.top3;
    case "bottom3":
      return P.bottom3;
    case "bottom3+eliminated":
      return P.bottom3 + P.eliminated;
  }
  switch (r.teamEvent) {
    case "teamWonMember":
      return P.teamWonMember;
    case "teamWonCaptain":
      return P.teamWonMember + P.teamWonCaptainBonus;
    case "teamLost":
      return P.teamLost;
    case "teamLostCaptain":
      return P.teamLost + P.teamLostCaptainPenalty;
    case "teamLostBottom":
      return P.teamLost + P.bottom3;
    case "teamLostBottomCaptain":
      return P.teamLost + P.bottom3 + P.teamLostCaptainPenalty;
    case "teamLostElim":
      return P.teamLost + P.eliminated;
    case "teamLostBottomElim":
      return P.teamLost + P.bottom3 + P.eliminated;
  }
  return 0;
}

export function eventLabel(
  r: { indivEvent?: string; teamEvent?: string },
  CHALLENGE_EVENTS: { value: string; label: string }[],
  TEAM_EVENTS: { value: string; label: string }[]
): string {
  if (r.indivEvent) return CHALLENGE_EVENTS.find((e) => e.value === r.indivEvent)?.label ?? r.indivEvent;
  if (r.teamEvent) return TEAM_EVENTS.find((e) => e.value === r.teamEvent)?.label ?? r.teamEvent;
  return "—";
}

export function contestantPoints(contestantId: string, episodes: Episode[], season: Season): number {
  let t = 0;
  const P = season.points;
  for (const ep of episodes) {
    for (const ch of ep.challenges) {
      const r = ch.results.find((r) => r.contestantId === contestantId);
      if (!r) continue;
      t += eventPts(r, P);
    }
  }
  for (const place of ["1", "2", "3"] as const) {
    if (season.finalists[place] === contestantId) t += season.finalist_bonuses[place];
  }
  return t;
}

export function isEliminated(contestantId: string, episodes: Episode[]): boolean {
  for (const ep of episodes) {
    for (const ch of ep.challenges) {
      for (const r of ch.results) {
        if (
          r.contestantId === contestantId &&
          (r.indivEvent === "bottom3+eliminated" || r.teamEvent === "teamLostElim" || r.teamEvent === "teamLostBottomElim")
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

export function finalistPlace(contestantId: string, season: Season): 1 | 2 | 3 | null {
  for (const place of [1, 2, 3] as const) {
    if (season.finalists[String(place) as "1" | "2" | "3"] === contestantId) return place;
  }
  return null;
}

export function teamRoster(team: Team, picks: DraftPick[], contestants: Contestant[]): Contestant[] {
  const byId = new Map(contestants.map((c) => [c.id, c]));
  return picks
    .filter((p) => p.team === team)
    .sort((a, b) => a.pick_order - b.pick_order)
    .map((p) => byId.get(p.contestant_id))
    .filter((c): c is Contestant => Boolean(c));
}

export function teamTotal(team: Team, picks: DraftPick[], contestants: Contestant[], episodes: Episode[], season: Season): number {
  return teamRoster(team, picks, contestants).reduce((s, c) => s + contestantPoints(c.id, episodes, season), 0);
}

export function draftTurn(picks: DraftPick[], poolSize: number): Team | null {
  const n = picks.length;
  if (n >= poolSize) return null;
  return n % 2 === 0 ? "red" : "blue";
}

export { eventPts };
