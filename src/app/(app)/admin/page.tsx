"use client";

// Admin workspace: lines, processes, users, scoping. Manager-only mutations are
// enforced server-side; the UI simply surfaces them.
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

export default function AdminPage() {
  const me = useQuery(api.organizations.me);
  const lines = useQuery(api.organizations.listLines);
  const processes = useQuery(api.organizations.listProcesses);
  const users = useQuery(api.organizations.listUsers);

  const createLine = useMutation(api.organizations.createLine);
  const createProcess = useMutation(api.organizations.createProcess);
  const setUserRole = useMutation(api.organizations.setUserRole);
  const assignUserProcess = useMutation(api.organizations.assignUserProcess);

  const [lineName, setLineName] = useState("");
  const [procName, setProcName] = useState("");
  const [procCategory, setProcCategory] = useState("core");
  const [procLine, setProcLine] = useState<string>("");

  if (me && me.provisioned && me.role !== "manager") {
    return (
      <div>
        <h1>Admin</h1>
        <p className="muted">Manager role required.</p>
      </div>
    );
  }

  return (
    <div>
      <h1>Admin</h1>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Lines</h2>
        <div className="row">
          <div style={{ flex: 1 }}>
            <label>New line</label>
            <input value={lineName} onChange={(e) => setLineName(e.target.value)} placeholder="e.g. Laboratory" />
          </div>
          <button
            onClick={async () => {
              if (!lineName.trim()) return;
              await createLine({ name: lineName.trim() });
              setLineName("");
            }}
          >
            Add line
          </button>
        </div>
        <ul className="muted">{lines?.map((l) => <li key={l._id}>{l.name}</li>)}</ul>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Processes</h2>
        <div className="row">
          <div style={{ flex: 1 }}>
            <label>Name</label>
            <input value={procName} onChange={(e) => setProcName(e.target.value)} placeholder="e.g. Sample handling" />
          </div>
          <div>
            <label>Category</label>
            <select value={procCategory} onChange={(e) => setProcCategory(e.target.value)}>
              <option value="strategic">strategic</option>
              <option value="core">core</option>
              <option value="support">support</option>
              <option value="evaluation">evaluation</option>
            </select>
          </div>
          <div>
            <label>Line (optional)</label>
            <select value={procLine} onChange={(e) => setProcLine(e.target.value)}>
              <option value="">—</option>
              {lines?.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={async () => {
              if (!procName.trim()) return;
              await createProcess({
                name: procName.trim(),
                category: procCategory,
                ...(procLine ? { lineId: procLine as Id<"lines"> } : {}),
              });
              setProcName("");
            }}
          >
            Add process
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th>Process</th>
              <th>Category</th>
            </tr>
          </thead>
          <tbody>
            {processes?.map((p) => (
              <tr key={p._id}>
                <td>{p.name}</td>
                <td className="muted">{p.category ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Users &amp; scope</h2>
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Assign process</th>
            </tr>
          </thead>
          <tbody>
            {users?.map((u) => (
              <tr key={u._id}>
                <td>
                  {u.name}
                  <div className="muted" style={{ fontSize: "0.75rem" }}>{u.email}</div>
                </td>
                <td>
                  <select
                    value={u.role}
                    onChange={(e) =>
                      setUserRole({
                        userId: u._id,
                        role: e.target.value as "manager" | "user" | "external",
                      })
                    }
                  >
                    <option value="manager">manager</option>
                    <option value="user">user</option>
                    <option value="external">external</option>
                  </select>
                </td>
                <td>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (!e.target.value) return;
                      assignUserProcess({
                        userId: u._id,
                        processId: e.target.value as Id<"processes">,
                      });
                      e.target.value = "";
                    }}
                  >
                    <option value="">assign…</option>
                    {processes?.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
