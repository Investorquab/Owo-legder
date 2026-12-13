"use client";

export function PrintButton() {
  return (
    <button type="button" className="btn ghost small no-print" onClick={() => window.print()}>
      Print or save as PDF
    </button>
  );
}
