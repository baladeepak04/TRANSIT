"use client";

import { useEffect, useState } from "react";
import DataTable, { Column } from "@/components/DataTable";
import StatusBadge from "@/components/StatusBadge";

type Vehicle = {
  id: string;
  regNumber: string;
  name: string;
  type: string;
  maxLoadCapacity: number;
  odometer: number;
  acquisitionCost: number;
  status: string;
};

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    regNumber: "",
    name: "",
    type: "",
    maxLoadCapacity: "",
    odometer: "0",
    acquisitionCost: "",
  });

  function load() {
    fetch("/api/vehicles")
      .then((r) => r.json())
      .then(setVehicles);
  }

  useEffect(load, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        maxLoadCapacity: parseFloat(form.maxLoadCapacity),
        odometer: parseFloat(form.odometer || "0"),
        acquisitionCost: parseFloat(form.acquisitionCost),
      }),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(typeof body.error === "string" ? body.error : "Could not save vehicle.");
      return;
    }
    setShowForm(false);
    setForm({ regNumber: "", name: "", type: "", maxLoadCapacity: "", odometer: "0", acquisitionCost: "" });
    load();
  }

  const columns: Column<Vehicle>[] = [
    { header: "Reg. Number", render: (v) => v.regNumber },
    { header: "Name", render: (v) => v.name },
    { header: "Type", render: (v) => v.type },
    { header: "Max Load (kg)", render: (v) => v.maxLoadCapacity },
    { header: "Odometer", render: (v) => v.odometer.toLocaleString() },
    { header: "Status", render: (v) => <StatusBadge status={v.status} /> },
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Vehicle Registry</h1>
          <p className="mt-1 text-sm text-slate-500">{vehicles.length} vehicles on record.</p>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500"
        >
          {showForm ? "Cancel" : "Add Vehicle"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-slate-800 p-4 md:grid-cols-3">
          <input required placeholder="Registration Number" value={form.regNumber}
            onChange={(e) => setForm({ ...form, regNumber: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input required placeholder="Name / Model" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input required placeholder="Type (Truck, Van...)" value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input required type="number" placeholder="Max Load Capacity (kg)" value={form.maxLoadCapacity}
            onChange={(e) => setForm({ ...form, maxLoadCapacity: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input type="number" placeholder="Odometer" value={form.odometer}
            onChange={(e) => setForm({ ...form, odometer: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input required type="number" placeholder="Acquisition Cost" value={form.acquisitionCost}
            onChange={(e) => setForm({ ...form, acquisitionCost: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          {error && <p className="col-span-full text-sm text-rose-400">{error}</p>}
          <button type="submit" className="col-span-full rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500">
            Save Vehicle
          </button>
        </form>
      )}

      <div className="mt-6">
        <DataTable columns={columns} rows={vehicles} emptyMessage="No vehicles yet — add your first one above." />
      </div>
    </div>
  );
}
