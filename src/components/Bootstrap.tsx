"use client";

// Provisions the Convex org/user rows for the active Clerk organization. Runs
// once whenever the active org changes. Renders a gate when no org is selected,
// because every backend query requires an active organization.
import { useEffect, useState } from "react";
import { useOrganization } from "@clerk/nextjs";
import { OrganizationSwitcher } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";

export function Bootstrap({ children }: { children: React.ReactNode }) {
  const { organization, isLoaded } = useOrganization();
  const ensureMembership = useMutation(api.organizations.ensureMembership);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    if (!organization) {
      setReady(false);
      return;
    }
    let cancelled = false;
    ensureMembership()
      .then(() => !cancelled && setReady(true))
      .catch(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, [isLoaded, organization, ensureMembership]);

  if (!isLoaded) return <div className="main muted">Loading…</div>;

  if (!organization) {
    return (
      <div className="center-screen">
        <div className="card" style={{ maxWidth: 440, textAlign: "center" }}>
          <h1>Select or create an organization</h1>
          <p className="muted">
            The QMS is multi-tenant — pick an organization to continue.
          </p>
          <div style={{ display: "flex", justifyContent: "center", marginTop: "1rem" }}>
            <OrganizationSwitcher hidePersonal afterCreateOrganizationUrl="/dashboard" />
          </div>
        </div>
      </div>
    );
  }

  if (!ready) return <div className="main muted">Provisioning organization…</div>;
  return <>{children}</>;
}
