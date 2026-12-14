import { NextResponse } from "next/server";

/**
 * Online payment is not available: there is no payment processor behind the site.
 * This endpoint used to mark a booking as paid without taking any money.
 */
export async function POST() {
  return NextResponse.json(
    { error: "Online payment is not available. Payment is collected at the time of service." },
    { status: 410 }
  );
}
