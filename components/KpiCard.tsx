export default function KpiCard({
  label,
  value,
  accent = "emerald",
}: {
  label: string;
  value: string | number;
  accent?: "emerald" | "amber" | "rose" | "sky";
}) {
  const accents: Record<string, string> = {
    emerald: "text-emerald-400",
    amber: "text-amber-400",
    rose: "text-rose-400",
    sky: "text-sky-400",
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${accents[accent]}`}>{value}</p>
    </div>
  );
}
