import { disposalCsv } from "../../../lib/export";
import { loadInput } from "../../../lib/load";

export async function GET(request: Request): Promise<Response> {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const loaded = await loadInput(params);
  if (!loaded.ok) {
    const status = loaded.reason === "limit" ? 429 : loaded.reason === "failed" ? 502 : 400;
    return new Response(`No export: ${loaded.reason}\n`, {
      status,
      headers: { "content-type": "text/plain" },
    });
  }
  const name = loaded.input.kind === "example" ? "owo-ledger-example-2026.csv" : "owo-ledger-sales-2026.csv";
  return new Response(disposalCsv(loaded.input), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "private, no-store",
    },
  });
}
