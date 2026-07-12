"use client";

import { useEffect, useState } from "react";
import DataTable, { Column } from "@/components/DataTable";

type MaintenanceLog = {
  id: string;
  serviceType: string;
  description: string | null;
  openedAt: string;
  closedAt: string | null;
  cost: number | null;
  isActive: boolean;
  vehicle: { regNumber: string; name: string };
};

type Option = { id: string; label: string };

export default function MaintenancePage() {
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [vehicleOptions, setVehicleOptions] = useState<Option[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ vehicleId: "", serviceType: "", description: "" });

  function load() {
    fetch("/api/maintenance").then((r) => r.json()).then(setLogs);
    fetch("/api/vehicles")
      .then((r) => r.json())
      .then((vs) =>
        setVehicleOptions(
          vs
            .filter((v: any) => v.status !== "ON_TRIP" && v.status !== "RETIRED")
            .map((v: any) => ({ id: v.id, label: `${v.regNumber} — ${v.name}` }))
        )
      );
  }
  useEffect(load, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(typeof body.error === "string" ? body.error : "Could not open maintenance record.");
      return;
    }
    setShowForm(false);
    setForm({ vehicleId: "", serviceType: "", description: "" });
    load();
  }

  async function handleClose(id: string) {
    const cost = prompt("Final maintenance cost (optional):");
    const res = await fetch(`/api/maintenance/${id}/close`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cost: cost ? parseFloat(cost) : undefined }),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(typeof body.error === "string" ? body.error : "Could not close maintenance record.");
      return;
    }
    load();
  }

  const columns: Column<MaintenanceLog>[] = [
    { header: "Vehicle", render: (m) => `${m.vehicle.regNumber} — ${m.vehicle.name}` },
    { header: "Service Type", render: (m) => m.serviceType },
    { header: "Opened", render: (m) => new Date(m.openedAt).toLocaleDateString() },
    { header: "Closed", render: (m) => (m.closedAt ? new Date(m.closedAt).toLocaleDateString() : "—") },
    { header: "Cost", render: (m) => (m.cost != null ? m.cost.toLocaleString() : "—") },
    {
      header: "Status",
      render: (m) => (
        <span className={m.isActive ? "text-amber-400" : "text-emerald-400"}>{m.isActive ? "In Shop" : "Closed"}</span>
      ),
    },
    {
      header: "Actions",
      render: (m) =>
        m.isActive ? (
          <button onClick={() => handleClose(m.id)} className="text-xs text-emerald-400 hover:underline">
            Close Maintenance
          </button>
        ) : (
          <span className="text-xs text-slate-600">—</span>
        ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Maintenance</h1>
          <p className="mt-1 text-sm text-slate-500">Opening a record puts the vehicle In Shop; closing restores it.</p>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500"
        >
          {showForm ? "Cancel" : "Open Maintenance"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-slate-800 p-4 md:grid-cols-3">
          <select required value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm">
            <option value="">Select vehicle</option>
            {vehicleOptions.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
          </select>
          <input required placeholder="Service Type (e.g. Full Service)" value={form.serviceType}
            onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input placeholder="Description (optional)" value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          {error && <p className="col-span-full text-sm text-rose-400">{error}</p>}
          <button type="submit" className="col-span-full rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500">
            Open Maintenance Record
          </button>
        </form>
      )}

      {!showForm && error && <p className="mt-3 text-sm text-rose-400">{error}</p>}

      <div className="mt-6">
        <DataTable columns={columns} rows={logs} emptyMessage="No maintenance records yet." />
      </div>
    </div>
  );
}
