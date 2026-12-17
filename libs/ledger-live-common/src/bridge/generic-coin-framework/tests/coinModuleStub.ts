export function asCoinModule<T extends object>(api: T): T {
  return {
    craftTransactionData: () => ({ type: "none" }),
    getBalance: async () => [],
    ...api,
  };
}
