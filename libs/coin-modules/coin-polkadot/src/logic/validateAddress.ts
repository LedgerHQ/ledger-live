import { isValidAddress } from "../common";
import type { PolkadotConfig } from "../config";

export async function validateAddress(config: PolkadotConfig, address: string): Promise<boolean> {
  const { ss58Prefix } = config;
  return (
    isValidAddress(address) || (ss58Prefix !== undefined && isValidAddress(address, ss58Prefix))
  );
}
