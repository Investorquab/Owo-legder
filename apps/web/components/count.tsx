"use client";

import { useEffect, useState } from "react";

/**
 * A number that runs from `from` to `to` once, after the thread between wallets has drawn.
 * Screen readers get the final number at once; reduced motion shows it without the run.
 */
export function Count({
  from,
  to,
  delayMs = 450,
  ms = 900,
}: {
  from: number;
  to: number;
  delayMs?: number;
  ms?: number;
}) {
  const [n, setN] = useState(from);
  useEffect(() => {
    if (from === to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(to);
      return;
    }
    let frame = 0;
    const start = performance.now() + delayMs;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      const eased = 1 - (1 - t) ** 3;
      setN(Math.round(from + (to - from) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to, delayMs, ms]);
  return (
    <>
      <span className="sr-only">{to}</span>
      <span aria-hidden="true">{n}</span>
    </>
  );
}
