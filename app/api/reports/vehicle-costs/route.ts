import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getVehicleCostReport } from "@/lib/business-logic";

export async function GET() {
  const vehicles = await prisma.vehicle.findMany();
  const reports = await Promise.all(
    vehicles.map(async (v) => {
      const report = await getVehicleCostReport(v.id);
      return {
        regNumber: v.regNumber,
        name: v.name,
        status: v.status,
        ...report,
      };
    })
  );
  return NextResponse.json(reports);
}
