import type { CSSProperties } from "react";

const REGION_COLORS: Record<string, { bg: string; fg: string }> = {
  Europe: { bg: "#1a5276", fg: "#6ab0f5" },
  "Asia-Pacific": { bg: "#1a3a2a", fg: "#6af5b0" },
  Africa: { bg: "#3a2a1a", fg: "#f5c06a" },
  Americas: { bg: "#3a1a1a", fg: "#f56a6a" },
};

// For any region typed in during Settings (custom seasons aren't limited to
// the 4 seeded regions) that isn't one of the above, pick a deterministic
// color from this curated palette instead of falling back to plain grey —
// every pair here is pre-checked to clear WCAG AA contrast on its own
// background, same bar as the 4 seeded regions.
const FALLBACK_PALETTE: { bg: string; fg: string }[] = [
  { bg: "#2a1a3a", fg: "#b58af5" }, // purple
  { bg: "#0a3a3a", fg: "#5af5f5" }, // teal
  { bg: "#3a1a2a", fg: "#f56ab0" }, // pink
  { bg: "#3a3a0a", fg: "#f5f56a" }, // yellow
  { bg: "#1a1a4a", fg: "#8a8af5" }, // indigo
];

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function regionColor(region: string): { bg: string; fg: string } {
  if (REGION_COLORS[region]) return REGION_COLORS[region];
  return FALLBACK_PALETTE[hashString(region) % FALLBACK_PALETTE.length];
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export function contestantAvatar(name: string, region: string): string {
  const { bg, fg } = regionColor(region);
  const initials = initialsOf(name);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="${bg}"/><text x="50" y="62" font-family="Segoe UI,Arial,sans-serif" font-size="38" font-weight="bold" fill="${fg}" text-anchor="middle">${initials}</text></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

export function regionClass(region: string): string {
  return "region-" + region.replace(/\s+/g, "-");
}

/** Inline style for regions outside the 4 CSS-defined classes (region-pill still gets the base class for sizing/padding). */
export function regionPillStyle(region: string): CSSProperties | undefined {
  if (REGION_COLORS[region]) return undefined; // handled by the existing CSS class
  const { bg, fg } = regionColor(region);
  return { background: bg, color: fg };
}
