import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, Permissions, hasPermission } from "@/lib/auth";
import { createTrip, BusinessRuleError } from "@/lib/business-logic";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const tripSchema = z.object({
  source: z.string().min(1),
  destination: z.string().min(1),
  vehicleId: z.string().min(1),
  driverId: z.string().min(1),
  cargoWeight: z.number().positive(),
  plannedDistance: z.number().positive(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || undefined;

  const trips = await prisma.trip.findMany({
    where: status ? { status: status as any } : {},
    include: { vehicle: true, driver: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(trips);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission((session?.user as any)?.role, Permissions.createTrips)) {
    return NextResponse.json({ error: "Not authorized to create trips." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = tripSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  try {
    const trip = await createTrip(parsed.data);
    return NextResponse.json(trip, { status: 201 });
  } catch (err) {
    if (err instanceof BusinessRuleError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    throw err;
  }
}
