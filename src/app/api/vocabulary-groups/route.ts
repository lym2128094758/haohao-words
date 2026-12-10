import { NextResponse } from "next/server";
import { getVocabularyGroups } from "@/lib/vocab-store";

export async function POST() {
  return NextResponse.json({ success: true, data: getVocabularyGroups() });
}
