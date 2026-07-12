"use client";

import { useEffect, useState } from "react";
import DataTable, { Column } from "@/components/DataTable";

type FuelLog = { id: string; liters: number; cost: number; date: string; vehicle?: { regNumber: string } };
type Expense = { id: string; category: string; amount: number; note: string | null; date: string; vehicle?: { regNumber: string } };
type Option = { id: string; label: string };

export default function FuelExpensesPage() {
  const [fuelLogs, setFuelLogs] = useState<FuelLog[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [vehicleOptions, setVehicleOptions] = useState<Option[]>([]);
  const [error, setError] = useState("");

  const [fuelForm, setFuelForm] = useState({ vehicleId: "", liters: "", cost: "" });
  const [expenseForm, setExpenseForm] = useState({ vehicleId: "", category: "TOLL", amount: "", note: "" });

  function load() {
    fetch("/api/fuel-logs").then((r) => r.json()).then(setFuelLogs);
    fetch("/api/expenses").then((r) => r.json()).then(setExpenses);
    fetch("/api/vehicles")
      .then((r) => r.json())
      .then((vs) => setVehicleOptions(vs.map((v: any) => ({ id: v.id, label: v.regNumber }))));
  }
  useEffect(load, []);

  async function submitFuel(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/fuel-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...fuelForm, liters: parseFloat(fuelForm.liters), cost: parseFloat(fuelForm.cost) }),
    });
    const body = await res.json();
    if (!res.ok) return setError(typeof body.error === "string" ? body.error : "Could not save fuel log.");
    setFuelForm({ vehicleId: "", liters: "", cost: "" });
    load();
  }

  async function submitExpense(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...expenseForm, amount: parseFloat(expenseForm.amount) }),
    });
    const body = await res.json();
    if (!res.ok) return setError(typeof body.error === "string" ? body.error : "Could not save expense.");
    setExpenseForm({ vehicleId: "", category: "TOLL", amount: "", note: "" });
    load();
  }

  const fuelColumns: Column<FuelLog>[] = [
    { header: "Vehicle", render: (f) => f.vehicle?.regNumber ?? "—" },
    { header: "Liters", render: (f) => f.liters },
    { header: "Cost", render: (f) => f.cost.toLocaleString() },
    { header: "Date", render: (f) => new Date(f.date).toLocaleDateString() },
  ];

  const expenseColumns: Column<Expense>[] = [
    { header: "Vehicle", render: (e) => e.vehicle?.regNumber ?? "—" },
    { header: "Category", render: (e) => e.category },
    { header: "Amount", render: (e) => e.amount.toLocaleString() },
    { header: "Note", render: (e) => e.note ?? "—" },
    { header: "Date", render: (e) => new Date(e.date).toLocaleDateString() },
  ];

  return (
    <div>
      <h1 className="text-xl font-semibold text-white">Fuel & Expenses</h1>
      {error && <p className="mt-2 text-sm text-rose-400">{error}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-300">Log Fuel</h2>
          <form onSubmit={submitFuel} className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-slate-800 p-4">
            <select required value={fuelForm.vehicleId} onChange={(e) => setFuelForm({ ...fuelForm, vehicleId: e.target.value })}
              className="col-span-2 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm">
              <option value="">Select vehicle</option>
              {vehicleOptions.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
            <input required type="number" placeholder="Liters" value={fuelForm.liters}
              onChange={(e) => setFuelForm({ ...fuelForm, liters: e.target.value })}
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
            <input required type="number" placeholder="Cost" value={fuelForm.cost}
              onChange={(e) => setFuelForm({ ...fuelForm, cost: e.target.value })}
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
            <button type="submit" className="col-span-2 rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500">
              Save Fuel Log
            </button>
          </form>
          <div className="mt-4">
            <DataTable columns={fuelColumns} rows={fuelLogs} emptyMessage="No fuel logs yet." />
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-slate-300">Log Expense</h2>
          <form onSubmit={submitExpense} className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-slate-800 p-4">
            <select required value={expenseForm.vehicleId} onChange={(e) => setExpenseForm({ ...expenseForm, vehicleId: e.target.value })}
              className="col-span-2 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm">
              <option value="">Select vehicle</option>
              {vehicleOptions.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
            <select value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm">
              <option value="TOLL">Toll</option>
              <option value="REPAIR">Repair</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="OTHER">Other</option>
            </select>
            <input required type="number" placeholder="Amount" value={expenseForm.amount}
              onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
            <input placeholder="Note (optional)" value={expenseForm.note}
              onChange={(e) => setExpenseForm({ ...expenseForm, note: e.target.value })}
              className="col-span-2 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
            <button type="submit" className="col-span-2 rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500">
              Save Expense
            </button>
          </form>
          <div className="mt-4">
            <DataTable columns={expenseColumns} rows={expenses} emptyMessage="No expenses yet." />
          </div>
        </div>
      </div>
    </div>
  );
}
