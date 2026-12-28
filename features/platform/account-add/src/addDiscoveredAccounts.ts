import type { AccountContext } from "@domain/entity-account-context";

export type DiscoveredAccountToAdd<Descriptor> = Readonly<{
  descriptor: Descriptor;
  context?: AccountContext;
  name?: string;
}>;

export type AddDiscoveredAccountsPorts<
  Descriptor,
  Account extends { readonly id: string },
> = Readonly<{
  sync: (account: DiscoveredAccountToAdd<Descriptor>) => Promise<Account>;
  isHeld: (account: Account, descriptor: Descriptor) => boolean;
  add: (accounts: readonly Account[]) => void;
}>;

export async function addDiscoveredAccounts<Descriptor, Account extends { readonly id: string }>(
  accounts: readonly DiscoveredAccountToAdd<Descriptor>[],
  { sync, isHeld, add }: AddDiscoveredAccountsPorts<Descriptor, Account>,
): Promise<void> {
  const results = await Promise.allSettled(accounts.map(account => sync(account)));
  const synced = results.flatMap((result, index) =>
    result.status === "fulfilled" && !isHeld(result.value, accounts[index].descriptor)
      ? [result.value]
      : [],
  );
  if (synced.length > 0) add(synced);

  const failures = results.flatMap(result => (result.status === "rejected" ? [result.reason] : []));
  if (failures.length > 0) {
    throw new Error(
      `${failures.length} of ${accounts.length} not synced: ${failures.map(String).join("; ")}`,
    );
  }
}
