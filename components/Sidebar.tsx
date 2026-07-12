"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/vehicles", label: "Vehicles" },
  { href: "/drivers", label: "Drivers" },
  { href: "/trips", label: "Trips" },
  { href: "/maintenance", label: "Maintenance" },
  { href: "/fuel-expenses", label: "Fuel & Expenses" },
  { href: "/reports", label: "Reports" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-60 flex-col justify-between border-r border-slate-800 bg-slate-950 text-slate-200">
      <div>
        <div className="px-5 py-6">
          <h1 className="text-lg font-semibold tracking-tight text-white">TransitOps</h1>
          <p className="text-xs text-slate-500">Fleet Operations</p>
        </div>
        <nav className="flex flex-col gap-1 px-3">
          {links.map((link) => {
            const active = pathname?.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-3 py-2 text-sm transition-colors ${
                  active ? "bg-emerald-600/15 text-emerald-400" : "text-slate-400 hover:bg-slate-900 hover:text-slate-100"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="p-3">
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full rounded-md px-3 py-2 text-left text-sm text-slate-400 hover:bg-slate-900 hover:text-slate-100"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
