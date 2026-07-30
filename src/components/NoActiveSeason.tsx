import Link from "next/link";

export default function NoActiveSeason() {
  return (
    <div className="empty-state">
      No season yet.{" "}
      <Link href="/settings" style={{ color: "var(--gold)" }}>
        Create one in Settings
      </Link>
      .
    </div>
  );
}
