// A recent blockhash for the memo transaction, so the RPC address stays on the server.
import { SolanaRpc } from "@owo/sources";
import { type Blockhash, sharedBlockhash } from "../../../lib/blockhash";

export const dynamic = "force-dynamic";

const latest = sharedBlockhash(async () => {
  const url = process.env.SOLANA_RPC_URL as string;
  const res = await new SolanaRpc(url).call<{ value: Blockhash }>("getLatestBlockhash", [
    { commitment: "confirmed" },
  ]);
  return res.value;
});

export async function GET(): Promise<Response> {
  if (!process.env.SOLANA_RPC_URL) return Response.json({ error: "not-configured" }, { status: 503 });
  try {
    return Response.json(await latest(), { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
