import { isSolanaNetwork } from "./assets";

export function formatIntentAddress(address: string, network: string): string {
  return isSolanaNetwork(network) ? address : `0x${address.replace(/^0x/i, "")}`;
}
