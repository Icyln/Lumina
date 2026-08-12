import { demoWriteGuard } from "@/lib/demo-mode";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { startPlan } from "@/lib/plans";
const schema = z.object({ planId: z.string() });
export async function POST(request: NextRequest) {
  const user = await apiUser();
  const demoBlocked = demoWriteGuard(user);
  if (demoBlocked) return demoBlocked;
  if (!user) return NextResponse.json({ message: "Please sign in." }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ message: "Plan not found." }, { status: 400 });
  const plan = await startPlan(user.id, parsed.data.planId);
  if (!plan) return NextResponse.json({ message: "Plan not found." }, { status: 404 });
  return NextResponse.json(plan);
}
