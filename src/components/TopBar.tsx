"use client";

import { OrganizationSwitcher, UserButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export function TopBar() {
  const me = useQuery(api.organizations.me);
  return (
    <div className="topbar">
      <div className="muted">
        {me && me.provisioned ? (
          <>
            {me.orgName} · <strong>{me.userName}</strong>{" "}
            <span className="badge not_applicable">{me.role}</span>
          </>
        ) : (
          "…"
        )}
      </div>
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
        <OrganizationSwitcher hidePersonal afterSelectOrganizationUrl="/dashboard" />
        <UserButton />
      </div>
    </div>
  );
}
