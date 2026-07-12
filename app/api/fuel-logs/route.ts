import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, Permissions, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const fuelSchema = z.object({
  vehicleId: z.string().min(1),
  tripId: z.string().optional(),
  liters: z.number().positive(),
  cost: z.number().positive(),
  date: z.coerce.date().optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const vehicleId = searchParams.get("vehicleId") || undefined;
  const logs = await prisma.fuelLog.findMany({
    where: vehicleId ? { vehicleId } : {},
    orderBy: { date: "desc" },
  });
  return NextResponse.json(logs);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission((session?.user as any)?.role, Permissions.manageFuelExpenses)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  const body = await req.json();
  const parsed = fuelSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const log = await prisma.fuelLog.create({ data: parsed.data });
  return NextResponse.json(log, { status: 201 });
}
