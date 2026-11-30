export interface Option<T extends string = string> {
  readonly value: T;
  readonly label: string;
}

export const FAMILY_OPTIONS: readonly Option[] = [
  { value: "ethereum", label: "Ethereum" },
  { value: "stellar", label: "Stellar" },
  { value: "solana", label: "Solana" },
  { value: "aptos", label: "Aptos" },
  { value: "cardano", label: "Cardano" },
  { value: "sui", label: "Sui" },
];

export const PAGE_SIZE_OPTIONS: readonly Option[] = [
  { value: "10", label: "10" },
  { value: "100", label: "100" },
  { value: "1000", label: "1000" },
];
