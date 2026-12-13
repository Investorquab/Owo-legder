// A local stand-in for CoinGecko and Solana RPC, serving fixture files over real HTTP.
import { readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";

export const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", "synthetic", name), "utf8"));
export const recorded = (name: string): unknown =>
  JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", "recorded", name), "utf8"));

export type Route = (
  url: URL,
  body: string,
  req: IncomingMessage,
) => { status?: number; json: unknown; headers?: Record<string, string> };

export interface StandIn {
  url: string;
  hits: Array<{ path: string; query: URLSearchParams; headers: IncomingMessage["headers"]; body: string }>;
  close: () => Promise<void>;
}

export async function standIn(route: Route): Promise<StandIn> {
  const hits: StandIn["hits"] = [];
  const server: Server = createServer((req: IncomingMessage, res: ServerResponse) => {
    let body = "";
    req.on("data", (c) => {
      body += c;
    });
    req.on("end", () => {
      const url = new URL(req.url ?? "/", "http://stand-in");
      hits.push({ path: url.pathname, query: url.searchParams, headers: req.headers, body });
      const r = route(url, body, req);
      res.writeHead(r.status ?? 200, { "content-type": "application/json", ...(r.headers ?? {}) });
      res.end(JSON.stringify(r.json));
    });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    hits,
    close: () => new Promise((ok) => server.close(() => ok())),
  };
}
