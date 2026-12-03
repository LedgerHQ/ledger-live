import type { Account } from "@ledgerhq/types-live";
import type { CantonAccount } from "@ledgerhq/coin-canton/types";
import type { ConcordiumAccount } from "@ledgerhq/coin-concordium/types";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { NetworkIdSchema } from "@domain/entity-network";
import { genAccount } from "../../mock/account";
import { registerAllCoins } from "../../coin-modules/load-all-coins";
import { toAccountGate } from "./accountGate";

registerAllCoins();

const accountOf = (currencyId: string): Account => ({
  ...genAccount(`gate-${currencyId}`, { currency: getCryptoCurrencyById("ethereum") }),
  currency: getCryptoCurrencyById(currencyId),
});

const canton = (isOnboarded: boolean): CantonAccount => ({
  ...accountOf("canton_network"),
  cantonResources: { isOnboarded, instrumentUtxoCounts: {}, pendingTransferProposals: [] },
});

const concordium = (isOnboarded: boolean): ConcordiumAccount => ({
  ...accountOf("concordium"),
  concordiumResources: {
    isOnboarded,
    credId: "c",
    publicKey: "p",
    identityIndex: 0,
    credNumber: 0,
    ipIdentity: 0,
  },
});

const targetOf = (currencyId: string) => {
  const descriptor = mockAddressAccountDescriptor({ network: NetworkIdSchema.parse(currencyId) });
  return { accountUUID: computeAccountUUID(descriptor), descriptor };
};

const readGate = (currencyId: string, synced: Account) => {
  const sync = jest.fn(async () => synced);
  return { sync, gate: toAccountGate(targetOf(currencyId), sync) };
};

describe("toAccountGate", () => {
  it.each(["optimism", "ethereum", "bitcoin", "solana", "tron"])(
    "answers no gate without a sync on %s, whose family cannot gate",
    async currencyId => {
      const { sync, gate } = readGate(currencyId, accountOf(currencyId));
      await expect(gate).resolves.toEqual({ gate: null });
      expect(sync).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["canton_network", canton(false), { type: "onboarding" }],
    ["canton_network", canton(true), null],
    ["concordium", concordium(false), { type: "onboarding" }],
    ["concordium", concordium(true), null],
  ])("syncs a %s account to read its onboarding gate", async (currencyId, synced, expected) => {
    const { sync, gate } = readGate(currencyId, synced);
    await expect(gate).resolves.toEqual({ gate: expected });
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it("syncs a family with its own account status even when it never gates", async () => {
    const { sync, gate } = readGate("kaspa", accountOf("kaspa"));
    await expect(gate).resolves.toEqual({ gate: null });
    expect(sync).toHaveBeenCalledTimes(1);
  });
});
