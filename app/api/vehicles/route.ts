import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, Permissions, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const vehicleSchema = z.object({
  regNumber: z.string().min(2),
  name: z.string().min(1),
  type: z.string().min(1),
  maxLoadCapacity: z.number().positive(),
  odometer: z.number().min(0).optional(),
  acquisitionCost: z.number().min(0),
  region: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || undefined;
  const type = searchParams.get("type") || undefined;
  const region = searchParams.get("region") || undefined;

  const vehicles = await prisma.vehicle.findMany({
    where: {
      ...(status ? { status: status as any } : {}),
      ...(type ? { type } : {}),
      ...(region ? { region } : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(vehicles);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission((session?.user as any)?.role, Permissions.manageVehicles)) {
    return NextResponse.json({ error: "Not authorized to manage vehicles." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = vehicleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  // Unique registration number check (DB unique constraint also enforces this)
  const existing = await prisma.vehicle.findUnique({ where: { regNumber: parsed.data.regNumber } });
  if (existing) {
    return NextResponse.json({ error: "A vehicle with this registration number already exists." }, { status: 409 });
  }

  const vehicle = await prisma.vehicle.create({ data: parsed.data });
  return NextResponse.json(vehicle, { status: 201 });
}
