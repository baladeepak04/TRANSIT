import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, Permissions, hasPermission } from "@/lib/auth";
import { completeTrip, BusinessRuleError } from "@/lib/business-logic";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission((session?.user as any)?.role, Permissions.createTrips)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  try {
    const trip = await completeTrip(params.id);
    return NextResponse.json(trip);
  } catch (err) {
    if (err instanceof BusinessRuleError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }
}
