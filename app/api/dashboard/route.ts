import { NextResponse } from "next/server";
import { getFleetKpis, getExpiringDocuments } from "@/lib/business-logic";

export async function GET() {
  const [kpis, expiring] = await Promise.all([getFleetKpis(), getExpiringDocuments(30)]);
  return NextResponse.json({ ...kpis, expiringLicenses: expiring.expiringLicenses });
}
