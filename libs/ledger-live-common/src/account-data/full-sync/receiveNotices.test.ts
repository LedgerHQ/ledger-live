import { accountDataExtra, subscribeToAccountData } from "@domain/api-account-data";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { createCoinModuleSource } from "@features/platform-account-source-coin-module";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account } from "@ledgerhq/types-live";
import { registerAllCoins } from "../../coin-modules/load-all-coins";
import { createCoinModuleHost } from "../coin-module/createCoinModuleHost";
import { createFullSyncSource } from "./createFullSyncSource";

registerAllCoins();

it("reads the Tezos address locally and the delegation notice from the latest stored operations", async () => {
  const descriptor = mockAddressAccountDescriptor({ network: "tezos" });
  const account = genAccount("delegation", {
    currency: getCryptoCurrencyById("tezos"),
    operationsSize: 1,
  });
  const delegate = {
    ...account.operations[0],
    type: "DELEGATE" as const,
    hasFailed: false,
    date: new Date("2026-01-01"),
  };
  const incoming = {
    ...delegate,
    type: "IN" as const,
    hash: "incoming",
    date: new Date("2026-01-02"),
  };
  let stored: Account | undefined = { ...account, operations: [], pendingOperations: [delegate] };
  const prepareCurrency = jest.fn();
  const findAccount = jest.fn(() => stored);
  let storeChanged!: () => void;
  const unsubscribe = jest.fn();
  const fullSync = createFullSyncSource({
    findAccount,
    prepareCurrency,
    updateAccountWithUpdater: jest.fn(),
    subscribe: listener => {
      storeChanged = listener;
      return unsubscribe;
    },
  });
  const source = createCoinModuleSource(createCoinModuleHost());
  const extra = accountDataExtra([source, fullSync]);
  const routed = extra.accountData.router;

  await expect(routed.read("receive", descriptor)).resolves.toMatchObject({
    sourceId: source.id,
  });
  expect(findAccount).not.toHaveBeenCalled();
  const onChange = jest.fn();
  const stop = subscribeToAccountData("receiveNotices", descriptor, onChange)(
    undefined,
    undefined,
    extra,
  );
  await expect(routed.read("receiveNotices", descriptor)).resolves.toMatchObject({
    data: { delegatedFunds: true },
  });

  stored = { ...stored, lastSyncDate: new Date() };
  storeChanged();
  expect(onChange).not.toHaveBeenCalled();
  stored = { ...stored, pendingOperations: [delegate, incoming] };
  storeChanged();
  expect(onChange).toHaveBeenCalledTimes(1);
  await expect(routed.read("receiveNotices", descriptor)).resolves.toEqual({
    sourceId: fullSync.id,
    data: {},
  });
  stored = { ...stored, operations: [incoming, delegate], pendingOperations: [] };
  storeChanged();
  expect(onChange).toHaveBeenCalledTimes(2);
  await expect(routed.read("receiveNotices", descriptor)).resolves.toMatchObject({ data: {} });
  stored = undefined;
  storeChanged();
  expect(onChange).toHaveBeenCalledTimes(3);
  await expect(routed.read("receiveNotices", descriptor)).resolves.toMatchObject({ data: {} });
  stop();
  expect(unsubscribe).toHaveBeenCalledTimes(1);
  expect(prepareCurrency).not.toHaveBeenCalled();
});
