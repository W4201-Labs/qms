"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";

export default function DashboardPage() {
  const processes = useQuery(api.organizations.listProcesses);
  const lines = useQuery(api.organizations.listLines);

  return (
    <div>
      <h1>Dashboard</h1>
      <p className="muted">
        Executive view. Readiness, coverage, overdue actions, and findings widgets
        light up as those domains come online (engine already computes them).
      </p>

      <div className="grid">
        <div className="card">
          <div className="stat">{processes?.length ?? "—"}</div>
          <div className="stat-label">Processes</div>
        </div>
        <div className="card">
          <div className="stat">{lines?.length ?? "—"}</div>
          <div className="stat-label">Lines</div>
        </div>
        <div className="card">
          <div className="stat">—</div>
          <div className="stat-label">Readiness</div>
        </div>
        <div className="card">
          <div className="stat">—</div>
          <div className="stat-label">Open findings</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Next steps</h2>
        <ol className="muted">
          <li>Admin → create lines &amp; processes, assign users.</li>
          <li>Standards → import a pack, decide applicability.</li>
          <li>Documents, controls, cycles → build coverage &amp; readiness.</li>
        </ol>
      </div>
    </div>
  );
}
