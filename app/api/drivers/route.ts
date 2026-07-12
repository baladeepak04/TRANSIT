import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, Permissions, hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const driverSchema = z.object({
  name: z.string().min(1),
  licenseNumber: z.string().min(2),
  licenseCategory: z.string().min(1),
  licenseExpiry: z.coerce.date(),
  contactNumber: z.string().min(5),
  safetyScore: z.number().min(0).max(100).optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || undefined;

  const drivers = await prisma.driver.findMany({
    where: status ? { status: status as any } : {},
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(drivers);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!hasPermission((session?.user as any)?.role, Permissions.manageDrivers)) {
    return NextResponse.json({ error: "Not authorized to manage drivers." }, { status: 403 });
  }

  const body = await req.json();
  const parsed = driverSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const existing = await prisma.driver.findUnique({ where: { licenseNumber: parsed.data.licenseNumber } });
  if (existing) {
    return NextResponse.json({ error: "A driver with this license number already exists." }, { status: 409 });
  }

  const driver = await prisma.driver.create({ data: parsed.data });
  return NextResponse.json(driver, { status: 201 });
}
