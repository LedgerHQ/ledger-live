import { ReceiveAddressUnknownError } from "@domain/entity-account-receive";
import eip55 from "eip55";

export function evmDeviceAddress(address: string): string {
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    throw new ReceiveAddressUnknownError("Invalid EVM receive address");
  }
  return eip55.encode(address);
}
