import { NextRequest, NextResponse } from "next/server";
import { searchPages } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  try {
    const results = await searchPages(q);
    return NextResponse.json({ results });
  } catch (error) {
    return NextResponse.json(
      { results: [], error: error instanceof Error ? error.message : "Search failed" },
      { status: 500 }
    );
  }
}
