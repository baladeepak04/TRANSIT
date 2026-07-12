"use client";

import { useEffect, useState } from "react";
import DataTable, { Column } from "@/components/DataTable";

type VehicleReport = {
  regNumber: string;
  name: string;
  status: string;
  totalFuelCost: number;
  totalExpenseCost: number;
  totalMaintenanceCost: number;
  totalOperationalCost: number;
  fuelEfficiency: number;
  roi: number;
};

function toCsv(rows: VehicleReport[]) {
  const headers = [
    "Reg Number", "Name", "Status", "Fuel Cost", "Expense Cost", "Maintenance Cost",
    "Total Operational Cost", "Fuel Efficiency (km/l)", "ROI",
  ];
  const lines = rows.map((r) =>
    [r.regNumber, r.name, r.status, r.totalFuelCost, r.totalExpenseCost, r.totalMaintenanceCost,
     r.totalOperationalCost, r.fuelEfficiency.toFixed(2), r.roi.toFixed(2)].join(",")
  );
  return [headers.join(","), ...lines].join("\n");
}

export default function ReportsPage() {
  const [reports, setReports] = useState<VehicleReport[]>([]);

  useEffect(() => {
    fetch("/api/reports/vehicle-costs").then((r) => r.json()).then(setReports);
  }, []);

  function downloadCsv() {
    const csv = toCsv(reports);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transitops-vehicle-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const columns: Column<VehicleReport>[] = [
    { header: "Vehicle", render: (r) => `${r.regNumber} — ${r.name}` },
    { header: "Fuel Cost", render: (r) => r.totalFuelCost.toLocaleString() },
    { header: "Expenses", render: (r) => r.totalExpenseCost.toLocaleString() },
    { header: "Maintenance", render: (r) => r.totalMaintenanceCost.toLocaleString() },
    { header: "Total Cost", render: (r) => r.totalOperationalCost.toLocaleString() },
    { header: "Fuel Efficiency (km/l)", render: (r) => r.fuelEfficiency.toFixed(2) },
    { header: "ROI", render: (r) => r.roi.toFixed(2) },
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Reports & Analytics</h1>
          <p className="mt-1 text-sm text-slate-500">Per-vehicle cost, efficiency, and ROI breakdown.</p>
        </div>
        <button onClick={downloadCsv} className="rounded-md border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:bg-slate-900">
          Export CSV
        </button>
      </div>

      <div className="mt-6">
        <DataTable columns={columns} rows={reports.map((r) => ({ ...r, id: r.regNumber }))} />
      </div>

      <p className="mt-3 text-xs text-slate-600">
        ROI uses revenue = 0 since revenue-per-trip isn&apos;t tracked in the current data model — add a rate/revenue
        field to Trip if you want a true profitability figure.
      </p>
    </div>
  );
}
