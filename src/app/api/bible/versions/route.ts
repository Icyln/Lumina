import { NextResponse } from "next/server";
import { getApiBibleKey, getBibleVersions } from "@/lib/bible";

export async function GET() {
  const configured = Boolean(getApiBibleKey());
  try {
    const versions = await getBibleVersions();
    return NextResponse.json({
      versions,
      provider: configured ? "API.Bible" : "World English Bible demo source",
      configured,
    });
  } catch (reason) {
    return NextResponse.json({
      versions: [{ id: "web", name: "World English Bible", abbreviation: "WEB", fallback: true }],
      provider: "World English Bible fallback",
      configured,
      warning: reason instanceof Error ? reason.message : "API.Bible versions could not be loaded.",
    });
  }
}
