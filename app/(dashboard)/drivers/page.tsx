"use client";

import { useEffect, useState } from "react";
import DataTable, { Column } from "@/components/DataTable";
import StatusBadge from "@/components/StatusBadge";

type Driver = {
  id: string;
  name: string;
  licenseNumber: string;
  licenseCategory: string;
  licenseExpiry: string;
  contactNumber: string;
  safetyScore: number;
  status: string;
};

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    licenseNumber: "",
    licenseCategory: "",
    licenseExpiry: "",
    contactNumber: "",
  });

  function load() {
    fetch("/api/drivers").then((r) => r.json()).then(setDrivers);
  }
  useEffect(load, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/drivers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(typeof body.error === "string" ? body.error : "Could not save driver.");
      return;
    }
    setShowForm(false);
    setForm({ name: "", licenseNumber: "", licenseCategory: "", licenseExpiry: "", contactNumber: "" });
    load();
  }

  const isExpired = (d: Driver) => new Date(d.licenseExpiry) < new Date();

  const columns: Column<Driver>[] = [
    { header: "Name", render: (d) => d.name },
    { header: "License No.", render: (d) => d.licenseNumber },
    { header: "Category", render: (d) => d.licenseCategory },
    {
      header: "License Expiry",
      render: (d) => (
        <span className={isExpired(d) ? "text-rose-400" : ""}>
          {new Date(d.licenseExpiry).toLocaleDateString()} {isExpired(d) && "(expired)"}
        </span>
      ),
    },
    { header: "Safety Score", render: (d) => d.safetyScore },
    { header: "Status", render: (d) => <StatusBadge status={d.status} /> },
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Driver Management</h1>
          <p className="mt-1 text-sm text-slate-500">{drivers.length} drivers on record.</p>
        </div>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500"
        >
          {showForm ? "Cancel" : "Add Driver"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-slate-800 p-4 md:grid-cols-3">
          <input required placeholder="Full Name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input required placeholder="License Number" value={form.licenseNumber}
            onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input required placeholder="License Category (LMV/HMV)" value={form.licenseCategory}
            onChange={(e) => setForm({ ...form, licenseCategory: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input required type="date" value={form.licenseExpiry}
            onChange={(e) => setForm({ ...form, licenseExpiry: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <input required placeholder="Contact Number" value={form.contactNumber}
            onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          {error && <p className="col-span-full text-sm text-rose-400">{error}</p>}
          <button type="submit" className="col-span-full rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500">
            Save Driver
          </button>
        </form>
      )}

      <div className="mt-6">
        <DataTable columns={columns} rows={drivers} emptyMessage="No drivers yet — add your first one above." />
      </div>
    </div>
  );
}
