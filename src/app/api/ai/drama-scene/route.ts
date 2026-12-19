import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, readDb } from "@/lib/db";
import { checkAiQuota } from "@/lib/rate-limit";
import { DramaGenreId, DRAMA_GENRE_MAP, generateDramaScene } from "@/lib/drama-theater-engine";
import { hasCuratedDramaScene } from "@/lib/curated-drama-bank";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const db = readDb();
  const user = getAuthUser(req, db);
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_TOKEN", message: "未登录或登录已过期" } },
      { status: 401 }
    );
  }

  let body: any = {};
  try {
    body = await req.json();
  } catch {}

  const word = String(body?.word || "").trim();
  const wordId =
    body?.word_id !== undefined && body?.word_id !== null && Number.isFinite(Number(body.word_id))
      ? Number(body.word_id)
      : undefined;

  if (!word && !wordId) {
    return NextResponse.json(
      { success: false, error: { code: "INVALID_WORD", message: "请提供需要生成剧场的单词" } },
      { status: 400 }
    );
  }

  const genre = typeof body?.genre === "string" ? body.genre : "palace_drama";
  const normalizedGenre: DramaGenreId =
    genre in DRAMA_GENRE_MAP ? (genre as DramaGenreId) : "palace_drama";
  const forceRefresh = Boolean(body?.force_refresh);
  const cacheKey = word ? `drama_v1:${word.toLowerCase()}:${normalizedGenre}` : "";
  const isCurated = Boolean(!forceRefresh && word && hasCuratedDramaScene(word, normalizedGenre));
  const isCached = Boolean(isCurated || (!forceRefresh && cacheKey && db.aiCache?.[cacheKey]));
  if (!isCached) {
    const quota = checkAiQuota(user, true);
    if (!quota.allowed) {
      return NextResponse.json(
        { success: false, error: { code: "RATE_LIMITED", message: quota.message } },
        { status: 429 }
      );
    }
  }

  const scene = await generateDramaScene({
    wordId,
    word,
    phonetic: typeof body?.phonetic === "string" ? body.phonetic : undefined,
    pos: typeof body?.pos === "string" ? body.pos : undefined,
    meaning: typeof body?.meaning === "string" ? body.meaning : undefined,
    example: typeof body?.example === "string" ? body.example : undefined,
    example_cn: typeof body?.example_cn === "string" ? body.example_cn : undefined,
    genre,
    forceRefresh,
  });

  return NextResponse.json({
    success: true,
    data: scene,
  });
}
