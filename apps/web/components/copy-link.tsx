"use client";

import { useState } from "react";

/** Copies a link to the report, which holds the group and any signatures, for an accountant. */
export function CopyLink({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn ghost small no-print"
      onClick={async () => {
        await navigator.clipboard.writeText(new URL(path, window.location.origin).toString());
        setDone(true);
      }}
    >
      {done ? "Link copied" : "Copy the link for your accountant"}
    </button>
  );
}
