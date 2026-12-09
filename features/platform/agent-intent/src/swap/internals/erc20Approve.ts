export const ERC20_APPROVE_SELECTOR = "0x095ea7b3";
export const ABI_WORD_HEX_LENGTH = 64;

function abiWord(hex: string): string {
  return hex.padStart(ABI_WORD_HEX_LENGTH, "0");
}

export function erc20ApproveCalldata(spender: string, amount: bigint): string {
  return `${ERC20_APPROVE_SELECTOR}${abiWord(spender.slice(2).toLowerCase())}${abiWord(amount.toString(16))}`;
}
