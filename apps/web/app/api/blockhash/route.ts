// A recent blockhash for the memo transaction, so the RPC address stays on the server.
import { SolanaRpc } from "@owo/sources";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const url = process.env.SOLANA_RPC_URL;
  if (!url) return Response.json({ error: "not-configured" }, { status: 503 });
  try {
    const res = await new SolanaRpc(url).call<{
      value: { blockhash: string; lastValidBlockHeight: number };
    }>("getLatestBlockhash", [{ commitment: "confirmed" }]);
    return Response.json(res.value, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
