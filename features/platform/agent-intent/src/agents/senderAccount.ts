const EVM_NETWORKS: ReadonlySet<string> = new Set(["ethereum", "ethereum_sepolia", "arc_testnet"]);
const SOLANA_NETWORKS: ReadonlySet<string> = new Set(["solana", "solana_devnet"]);

/** The fields of a Ledger Wallet account entry the match reads: its currency and address. */
export type AddressAccount = {
  readonly descriptor: { readonly network: string; readonly key: string };
};

/**
 * The account an intent is sent from, matched as the web app does: same currency id as the
 * intent's network, same address. The SDK sends EVM senders lowercase without `0x`; Solana
 * addresses are case-sensitive.
 */
export function findSenderAccount<Account extends AddressAccount>(
  accounts: readonly Account[],
  { network, sender }: { readonly network: string; readonly sender: string },
): Account | undefined {
  const normalize = addressNormalizer(network);
  if (normalize === undefined) return undefined;
  const target = normalize(sender);
  return accounts.find(
    ({ descriptor }) => descriptor.network === network && normalize(descriptor.key) === target,
  );
}

function addressNormalizer(network: string): ((address: string) => string) | undefined {
  if (EVM_NETWORKS.has(network)) return address => address.toLowerCase().replace(/^0x/, "");
  if (SOLANA_NETWORKS.has(network)) return address => address;
  return undefined;
}
