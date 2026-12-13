// The text the main wallet signs for a report. Kept apart from the hashing so the browser can import it.
export function reportMessageText(main: string, hash: string): string {
  return ["Owo Ledger report", `Main wallet ${main}`, `Report ${hash}`, "Signing sends no transaction."].join(
    "\n",
  );
}
