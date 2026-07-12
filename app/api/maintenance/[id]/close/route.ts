import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, Permissions, hasPermission } from "@/lib/auth";
import { closeMaintenance, BusinessRuleError } from "@/lib/business-logic";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!hasPermission((session?.user as any)?.role, Permissions.manageMaintenance)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  try {
    const log = await closeMaintenance(params.id, body.cost);
    return NextResponse.json(log);
  } catch (err) {
    if (err instanceof BusinessRuleError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }
}
