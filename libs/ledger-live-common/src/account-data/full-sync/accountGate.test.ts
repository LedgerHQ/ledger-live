import type { Account } from "@ledgerhq/types-live";
import type { CantonAccount } from "@ledgerhq/coin-canton/types";
import type { ConcordiumAccount } from "@ledgerhq/coin-concordium/types";
import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { genAccount } from "../../mock/account";
import { networkFromCurrencyId } from "@domain/entity-network";
import { fromLegacyAccount } from "../../account/accountDescriptor";
import { registerAllCoins } from "../../coin-modules/load-all-coins";
import { toAccountGate } from "./accountGate";

registerAllCoins();

const accountOf = (currencyId: string, fields: Partial<Account> = {}): Account => ({
  ...genAccount(currencyId, { currency: getCryptoCurrencyById("ethereum") }),
  currency: getCryptoCurrencyById(currencyId),
  used: false,
  operationsCount: 0,
  balance: new BigNumber(0),
  subAccounts: [],
  ...fields,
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

const sync = jest.fn(async (_target: unknown) => accountOf("ethereum"));

beforeEach(() => sync.mockClear());

/** Reads the gate of the account, the full sync answering the account itself. */
const read = (account: Account) => {
  const descriptor = {
    ...fromLegacyAccount(accountOf("ethereum")),
    network: networkFromCurrencyId(account.currency.id),
  };
  sync.mockImplementation(async () => account);
  return toAccountGate({ accountUUID: computeAccountUUID(descriptor), descriptor }, sync);
};

const onboarding = { gate: { type: "onboarding" } };

describe("toAccountGate", () => {
  it.each(["ethereum", "hedera", "ripple", "stellar"])(
    "answers no gate for a %s account, without a sync",
    async currencyId => {
      await expect(read(accountOf(currencyId))).resolves.toEqual({ gate: null });
      expect(sync).not.toHaveBeenCalled();
    },
  );

  it.each([{ ready: false, reason: "unrevealed" }, { ready: false }, { ready: true }, undefined])(
    "does not gate a Tezos account whose sync readiness is %o: a send reveals it",
    async readiness => {
      await expect(read(accountOf("tezos", { readiness }))).resolves.toEqual({ gate: null });
      expect(sync).not.toHaveBeenCalled();
    },
  );

  it("syncs a Canton account and requires its onboarding when not onboarded", async () => {
    await expect(read(canton(false))).resolves.toEqual(onboarding);
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it("does not gate an onboarded Canton account", async () => {
    await expect(read(canton(true))).resolves.toEqual({ gate: null });
  });

  it("syncs a Concordium account and requires its onboarding when not onboarded", async () => {
    await expect(read(concordium(false))).resolves.toEqual(onboarding);
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it("does not gate an onboarded Concordium account", async () => {
    await expect(read(concordium(true))).resolves.toEqual({ gate: null });
  });

  it.each(["canton_network", "concordium"])(
    "does not gate a %s account persisted without its resources, as the onboard flows skip it",
    async currencyId => {
      await expect(read(accountOf(currencyId))).resolves.toEqual({ gate: null });
    },
  );
});
