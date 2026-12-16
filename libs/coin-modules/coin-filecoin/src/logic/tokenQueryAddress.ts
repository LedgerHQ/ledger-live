import { convertAddressFilToEth } from "../network/addresses";

// The ERC-20 endpoints take the 0x form when the address has one. An f1/f3 address
// has none, so it is sent as is.
export function getTokenQueryAddress(address: string): { query: string; ethAddr: string | null } {
  try {
    const ethAddr = convertAddressFilToEth(address);
    if (ethAddr) return { query: ethAddr, ethAddr };
  } catch {
    // no 0x equivalent
  }
  return { query: address, ethAddr: null };
}
