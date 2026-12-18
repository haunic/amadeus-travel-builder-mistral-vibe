import { NextRequest, NextResponse } from "next/server";
import { searchLocations } from "@/lib/amadeus";
import { AmadeusApiError } from "@/lib/amadeus/http";
import { normalizeLocationKeyword } from "@/lib/amadeus/locations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("query")?.trim() ?? "";
  if (query.length < 2 || query.length > 100 || !normalizeLocationKeyword(query)) {
    return NextResponse.json(
      { error: "Enter between 2 and 100 characters for a valid location search." },
      { status: 400 },
    );
  }

  try {
    const result = await searchLocations(query);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AmadeusApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Location search is temporarily unavailable. Please try again." },
      { status: 502 },
    );
  }
}
