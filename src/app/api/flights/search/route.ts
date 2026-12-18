import { NextRequest, NextResponse } from "next/server";
import { searchFlights } from "@/lib/amadeus";
import { AmadeusApiError } from "@/lib/amadeus/http";
import { parseFlightSearchCriteria } from "@/lib/amadeus/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const validation = parseFlightSearchCriteria(request.nextUrl.searchParams);
  if (!validation.success) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  try {
    const result = await searchFlights(validation.data);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AmadeusApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Flight search is temporarily unavailable. Please try again." },
      { status: 502 },
    );
  }
}
