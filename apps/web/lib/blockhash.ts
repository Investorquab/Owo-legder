// One recent blockhash shared by every visitor for a few seconds, so the public route cannot be
// used to spend the server's RPC quota one call per request. A blockhash stays valid for about
// a minute, so ten seconds of sharing costs the memo transaction nothing.
export interface Blockhash {
  blockhash: string;
  lastValidBlockHeight: number;
}

export function sharedBlockhash(fetchOne: () => Promise<Blockhash>, ttlMs = 10_000) {
  let held: { at: number; value: Promise<Blockhash> } | null = null;
  return (now = Date.now()): Promise<Blockhash> => {
    if (held && now - held.at < ttlMs) return held.value;
    const value = fetchOne();
    held = { at: now, value };
    value.catch(() => {
      if (held?.value === value) held = null;
    });
    return value;
  };
}
