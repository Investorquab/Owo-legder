import type { GroupWallet } from "../../src/types";
import { MAIN } from "../build";

// A group of one signed wallet, MAIN.
export const soloGroup: GroupWallet[] = [{ address: MAIN, label: "Main", proof: "signed" }];
