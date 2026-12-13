import { disposalCsv } from "../../../lib/export";
import { loadInput } from "../../../lib/load";
import { countryFrom } from "../../../lib/report";

export async function GET(request: Request): Promise<Response> {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const loaded = await loadInput(params);
  if (!loaded.ok) {
    const status =
      loaded.reason === "limit"
        ? 429
        : loaded.reason === "too-large"
          ? 422
          : loaded.reason === "failed"
            ? 502
            : 400;
    return new Response(`No export: ${loaded.reason}\n`, {
      status,
      headers: { "content-type": "text/plain" },
    });
  }
  const country = countryFrom(params.c);
  const year = country === "GB" ? "uk-2026-27" : country === "ZA" ? "za-2026-27" : "2026";
  const name =
    loaded.input.kind === "sample" ? `owo-ledger-sample-trader-${year}.csv` : `owo-ledger-sales-${year}.csv`;
  return new Response(disposalCsv({ ...loaded.input, country }), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "private, no-store",
    },
  });
}
