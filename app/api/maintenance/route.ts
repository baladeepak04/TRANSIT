import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, Permissions, hasPermission } from "@/lib/auth";
import { openMaintenance, BusinessRuleError } from "@/lib/business-logic";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const maintenanceSchema = z.object({
  vehicleId: z.string().min(1),
  serviceType: z.string().min(1),
  description: z.string().optional(),
});

export async function GET() {
  const logs = await prisma.maintenanceLog.findMany({
    include: { vehicle: true },
    orderBy: { openedAt: "desc" },
  });
  return NextResponse.json(logs);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission((session?.user as any)?.role, Permissions.manageMaintenance)) {
    return NextResponse.json({ error: "Not authorized to manage maintenance." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = maintenanceSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  try {
    const log = await openMaintenance(parsed.data);
    return NextResponse.json(log, { status: 201 });
  } catch (err) {
    if (err instanceof BusinessRuleError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }
}
