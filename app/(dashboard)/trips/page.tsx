"use client";

import { useEffect, useState } from "react";
import DataTable, { Column } from "@/components/DataTable";
import StatusBadge from "@/components/StatusBadge";

type Trip = {
  id: string;
  source: string;
  destination: string;
  cargoWeight: number;
  plannedDistance: number;
  status: string;
  vehicle: { regNumber: string };
  driver: { name: string };
};

type Option = { id: string; label: string };

export default function TripsPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [vehicleOptions, setVehicleOptions] = useState<Option[]>([]);
  const [driverOptions, setDriverOptions] = useState<Option[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    source: "",
    destination: "",
    vehicleId: "",
    driverId: "",
    cargoWeight: "",
    plannedDistance: "",
  });

  function load() {
    fetch("/api/trips").then((r) => r.json()).then(setTrips);
    fetch("/api/vehicles?status=AVAILABLE")
      .then((r) => r.json())
      .then((vs) => setVehicleOptions(vs.map((v: any) => ({ id: v.id, label: `${v.regNumber} — ${v.name}` }))));
    fetch("/api/drivers?status=AVAILABLE")
      .then((r) => r.json())
      .then((ds) => setDriverOptions(ds.map((d: any) => ({ id: d.id, label: d.name }))));
  }
  useEffect(load, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/trips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        cargoWeight: parseFloat(form.cargoWeight),
        plannedDistance: parseFloat(form.plannedDistance),
      }),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(typeof body.error === "string" ? body.error : "Could not create trip.");
      return;
    }
    setShowForm(false);
    setForm({ source: "", destination: "", vehicleId: "", driverId: "", cargoWeight: "", plannedDistance: "" });
    load();
  }

  async function runAction(tripId: string, action: "dispatch" | "complete" | "cancel") {
    setError("");
    const res = await fetch(`/api/trips/${tripId}/${action}`, { method: "POST" });
    const body = await res.json();
    if (!res.ok) {
      setError(typeof body.error === "string" ? body.error : "Action failed.");
      return;
    }
    load();
  }

  const columns: Column<Trip>[] = [
    { header: "Route", render: (t) => `${t.source} → ${t.destination}` },
    { header: "Vehicle", render: (t) => t.vehicle.regNumber },
    { header: "Driver", render: (t) => t.driver.name },
    { header: "Cargo (kg)", render: (t) => t.cargoWeight },
    { header: "Distance (km)", render: (t) => t.plannedDistance },
    { header: "Status", render: (t) => <StatusBadge status={t.status} /> },
    {
      header: "Actions",
      render: (t) => (
        <div className="flex gap-2">
          {t.status === "DRAFT" && (
            <button onClick={() => runAction(t.id, "dispatch")} className="text-xs text-sky-400 hover:underline">
              Dispatch
            </button>
          )}
          {t.status === "DISPATCHED" && (
            <button onClick={() => runAction(t.id, "complete")} className="text-xs text-emerald-400 hover:underline">
              Complete
            </button>
          )}
          {(t.status === "DRAFT" || t.status === "DISPATCHED") && (
            <button onClick={() => runAction(t.id, "cancel")} className="text-xs text-rose-400 hover:underline">
              Cancel
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Trip Management</h1>
          <p className="mt-1 text-sm text-slate-500">{trips.length} trips on record.</p>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500"
        >
          {showForm ? "Cancel" : "New Trip"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-slate-800 p-4 md:grid-cols-3">
          <input required placeholder="Source" value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input required placeholder="Destination" value={form.destination}
            onChange={(e) => setForm({ ...form, destination: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <select required value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm">
            <option value="">Select available vehicle</option>
            {vehicleOptions.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
          </select>
          <select required value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm">
            <option value="">Select available driver</option>
            {driverOptions.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
          </select>
          <input required type="number" placeholder="Cargo Weight (kg)" value={form.cargoWeight}
            onChange={(e) => setForm({ ...form, cargoWeight: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input required type="number" placeholder="Planned Distance (km)" value={form.plannedDistance}
            onChange={(e) => setForm({ ...form, plannedDistance: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          {error && <p className="col-span-full text-sm text-rose-400">{error}</p>}
          <button type="submit" className="col-span-full rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500">
            Create Trip (Draft)
          </button>
        </form>
      )}

      {!showForm && error && <p className="mt-3 text-sm text-rose-400">{error}</p>}

      <div className="mt-6">
        <DataTable columns={columns} rows={trips} emptyMessage="No trips yet — create your first one above." />
      </div>
    </div>
  );
}
