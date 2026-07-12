"use client";

import { useEffect, useState } from "react";
import KpiCard from "@/components/KpiCard";

type DashboardData = {
  activeVehicles: number;
  availableVehicles: number;
  vehiclesInMaintenance: number;
  activeTrips: number;
  pendingTrips: number;
  driversOnDuty: number;
  fleetUtilizationPct: number;
  expiringLicenses: { id: string; name: string; licenseExpiry: string }[];
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data) return <p className="text-slate-500">Loading dashboard...</p>;

  return (
    <div>
      <h1 className="text-xl font-semibold text-white">Fleet Overview</h1>
      <p className="mt-1 text-sm text-slate-500">Live snapshot of your operations right now.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard label="Available Vehicles" value={data.availableVehicles} />
        <KpiCard label="Active Vehicles" value={data.activeVehicles} accent="sky" />
        <KpiCard label="In Maintenance" value={data.vehiclesInMaintenance} accent="amber" />
        <KpiCard label="Fleet Utilization" value={`${data.fleetUtilizationPct}%`} accent="emerald" />
        <KpiCard label="Active Trips" value={data.activeTrips} accent="sky" />
        <KpiCard label="Pending Trips" value={data.pendingTrips} accent="amber" />
        <KpiCard label="Drivers On Duty" value={data.driversOnDuty} accent="sky" />
      </div>

      <div className="mt-8">
        <h2 className="text-sm font-semibold text-slate-300">Licenses expiring within 30 days</h2>
        <div className="mt-3 rounded-lg border border-slate-800">
          {data.expiringLicenses.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">No licenses expiring soon.</p>
          ) : (
            <ul className="divide-y divide-slate-800">
              {data.expiringLicenses.map((d) => (
                <li key={d.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="text-slate-200">{d.name}</span>
                  <span className="text-rose-400">{new Date(d.licenseExpiry).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
