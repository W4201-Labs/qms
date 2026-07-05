import Link from "next/link";

const NAV: { href: string; label: string }[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/standards", label: "Standards" },
  { href: "/coverage", label: "Coverage" },
  { href: "/documents", label: "Documents" },
  { href: "/processes", label: "Processes" },
  { href: "/controls", label: "Controls" },
  { href: "/cycles", label: "Audit cycles" },
  { href: "/forms", label: "Forms" },
  { href: "/findings", label: "Findings" },
  { href: "/actions", label: "Action center" },
  { href: "/admin", label: "Admin" },
];

export function Sidebar() {
  return (
    <nav className="sidebar">
      <div className="brand">◈ Agnostic QMS</div>
      {NAV.map((n) => (
        <Link key={n.href} href={n.href}>
          {n.label}
        </Link>
      ))}
      <div className="spacer" />
      <div className="muted" style={{ fontSize: "0.7rem" }}>
        The standard is data.
      </div>
    </nav>
  );
}
