import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    success: true,
    data: { buildId: "20261202180236-local" },
  });
}
