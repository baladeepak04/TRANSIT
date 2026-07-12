const palette: Record<string, string> = {
  AVAILABLE: "bg-emerald-500/15 text-emerald-400",
  ON_TRIP: "bg-sky-500/15 text-sky-400",
  IN_SHOP: "bg-amber-500/15 text-amber-400",
  RETIRED: "bg-slate-500/15 text-slate-400",
  OFF_DUTY: "bg-slate-500/15 text-slate-400",
  SUSPENDED: "bg-rose-500/15 text-rose-400",
  DRAFT: "bg-slate-500/15 text-slate-400",
  DISPATCHED: "bg-sky-500/15 text-sky-400",
  COMPLETED: "bg-emerald-500/15 text-emerald-400",
  CANCELLED: "bg-rose-500/15 text-rose-400",
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${palette[status] ?? "bg-slate-500/15 text-slate-400"}`}>
      {status.replace("_", " ")}
    </span>
  );
}
