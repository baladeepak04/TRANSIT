import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, Permissions, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: params.id },
    include: { trips: true, maintenanceLogs: true, fuelLogs: true, expenses: true },
  });
  if (!vehicle) return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  return NextResponse.json(vehicle);
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission((session?.user as any)?.role, Permissions.manageVehicles)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const body = await req.json();
  const vehicle = await prisma.vehicle.findUnique({ where: { id: params.id } });
  if (!vehicle) return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });

  if (vehicle.status === "ON_TRIP" && body.status === "RETIRED") {
    return NextResponse.json({ error: "Cannot retire a vehicle that is currently on a trip." }, { status: 400 });
  }

  const updated = await prisma.vehicle.update({ where: { id: params.id }, data: body });
  return NextResponse.json(updated);
}
