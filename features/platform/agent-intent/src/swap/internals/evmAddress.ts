export function toPrefixedEvmAddress(address: string): string {
  const lowercase = address.trim().toLowerCase();
  return lowercase.startsWith("0x") ? lowercase : `0x${lowercase}`;
}
