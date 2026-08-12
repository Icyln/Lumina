import { NextResponse } from "next/server";

export const demoReadOnlyMessage = "This shared demo account is read-only. Create your own account to save changes.";

export function demoWriteGuard(user: { isDemo?: boolean } | null | undefined) {
  return user?.isDemo ? NextResponse.json({ message: demoReadOnlyMessage }, { status: 403 }) : null;
}
