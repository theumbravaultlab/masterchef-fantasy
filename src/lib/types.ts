export type Team = "red" | "blue";

export interface PointsConfig {
  wonChallenge: number;
  top3: number;
  bottom3: number;
  eliminated: number;
  teamWonMember: number;
  teamWonCaptainBonus: number;
  teamLost: number;
  teamLostCaptainPenalty: number;
}

export const POINT_KEYS: { key: keyof PointsConfig; label: string; default: number }[] = [
  { key: "wonChallenge", label: "Won Indiv. Challenge", default: 10 },
  { key: "top3", label: "Top", default: 5 },
  { key: "bottom3", label: "Bottom", default: -3 },
  { key: "eliminated", label: "Eliminated (+Bot)", default: -5 },
  { key: "teamWonMember", label: "Team Win (member)", default: 6 },
  { key: "teamWonCaptainBonus", label: "Team Win (captain +)", default: 4 },
  { key: "teamLost", label: "Team Loss", default: -2 },
  { key: "teamLostCaptainPenalty", label: "Team Loss (captain -)", default: -3 },
];

export const DEFAULT_POINTS: PointsConfig = {
  wonChallenge: 10,
  top3: 5,
  bottom3: -3,
  eliminated: -5,
  teamWonMember: 6,
  teamWonCaptainBonus: 4,
  teamLost: -2,
  teamLostCaptainPenalty: -3,
};

export interface FinalistBonuses {
  "1": number;
  "2": number;
  "3": number;
}

export interface Finalists {
  "1": string | null;
  "2": string | null;
  "3": string | null;
}

export interface Season {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  is_active: boolean;
  team_red_name: string;
  team_blue_name: string;
  points: PointsConfig;
  finalist_bonuses: FinalistBonuses;
  finalists: Finalists;
  draft_complete: boolean;
  created_at: string;
}

export interface Contestant {
  id: string;
  season_id: string;
  name: string;
  region: string;
  sort_order: number;
}

export interface DraftPick {
  id: string;
  season_id: string;
  contestant_id: string;
  team: Team;
  pick_order: number;
}

export const INDIV_EVENT = "" as const;
export type IndivEvent = "" | "wonChallenge" | "wonChallenge+top" | "top3" | "bottom3" | "bottom3+eliminated";
export type TeamEvent =
  | ""
  | "teamWonMember"
  | "teamWonCaptain"
  | "teamLost"
  | "teamLostCaptain"
  | "teamLostBottom"
  | "teamLostBottomCaptain"
  | "teamLostElim"
  | "teamLostBottomElim";

export const CHALLENGE_EVENTS: { value: IndivEvent; label: string }[] = [
  { value: "", label: "— no event —" },
  { value: "wonChallenge", label: "Won (+10)" },
  { value: "wonChallenge+top", label: "Won + Top (+15)" },
  { value: "top3", label: "Top (+5)" },
  { value: "bottom3", label: "Bottom (-3)" },
  { value: "bottom3+eliminated", label: "Eliminated (Bot+Elim)" },
];

export const TEAM_EVENTS: { value: TeamEvent; label: string }[] = [
  { value: "", label: "— no event —" },
  { value: "teamWonMember", label: "Team Win - Member (+6)" },
  { value: "teamWonCaptain", label: "Team Win - Captain (+10)" },
  { value: "teamLost", label: "Team Loss - Member (-2)" },
  { value: "teamLostCaptain", label: "Team Loss - Captain (-5)" },
  { value: "teamLostBottom", label: "Team Loss + Bottom (-5)" },
  { value: "teamLostBottomCaptain", label: "Team Loss + Bottom - Captain (-8)" },
  { value: "teamLostElim", label: "Eliminated - Lost Team (-7)" },
  { value: "teamLostBottomElim", label: "Eliminated - Lost Team + Bottom (-10)" },
];

export interface ChallengeResult {
  contestantId: string;
  indivEvent?: IndivEvent;
  teamEvent?: TeamEvent;
}

export interface Challenge {
  type: "individual" | "team";
  results: ChallengeResult[];
}

export interface Episode {
  id: string;
  season_id: string;
  ep_number: number;
  title: string;
  ep_date: string;
  challenges: Challenge[];
}

export const REGIONS = ["Europe", "Asia-Pacific", "Africa", "Americas"] as const;
