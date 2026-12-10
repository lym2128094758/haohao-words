import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const format = (req.nextUrl.searchParams.get("format") || "csv").toLowerCase();
  if (format === "txt") {
    const txt = [
      "serendipity - 意外发现珍奇事物的运气；机缘巧合",
      "ephemeral - 短暂的；转瞬即逝的",
      "ubiquitous - 无处不在的",
    ].join("\n");
    return new Response(txt, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": 'attachment; filename="vocab-import-template.txt"',
      },
    });
  }
  const csv = [
    "word,meaning",
    "serendipity,意外发现珍奇事物的运气；机缘巧合",
    "ephemeral,短暂的；转瞬即逝的",
    "ubiquitous,无处不在的",
  ].join("\n");
  return new Response("\uFEFF" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="vocab-import-template.csv"',
    },
  });
}
