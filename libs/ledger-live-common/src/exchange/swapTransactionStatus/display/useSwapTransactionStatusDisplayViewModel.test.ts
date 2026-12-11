/**
 * @jest-environment jsdom
 */
import { renderHook } from "@testing-library/react";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account } from "@ledgerhq/types-live";
import type { SwapTransactionStatusControllerViewModel } from "../hooks/useSwapTransactionStatusController";
import { useSwapTransactionStatusDisplayViewModel } from "./index";

jest.mock("../../providers/swap", () => ({
  getSwapProvider: jest.fn(() => new Promise(() => {})),
}));

jest.mock("@domain/entity-currency-crypto", () => ({
  ...jest.requireActual("@domain/entity-currency-crypto"),
  getDefaultExplorerView: jest.fn(currency => ({ currencyId: currency.id })),
  getTransactionExplorer: jest.fn(
    (explorerView, operationHash) => `https://${explorerView.currencyId}.test/tx/${operationHash}`,
  ),
}));

const hypercoreAccount = genAccount("hypercore", {
  currency: getCryptoCurrencyById("hypercore"),
  operationsSize: 0,
});
const ethereumAccount = genAccount("ethereum", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 0,
});
const ethereumAccountWithPayout = genAccount("ethereum-payout", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 1,
});
const payoutHash = ethereumAccountWithPayout.operations[0].hash;

function renderDisplayViewModel({
  provider,
  fromAccount,
  toAccount,
  operationHash,
  payinTxHash,
}: {
  provider: string;
  fromAccount: Account;
  toAccount: Account;
  operationHash?: string;
  payinTxHash?: string;
}) {
  const transactionStatus: SwapTransactionStatusControllerViewModel = {
    phase: "polling_visible",
    latestStatus: undefined,
    isInitialLoading: false,
    isSettled: false,
    details: {
      swapId: "swap-1",
      provider,
      fromAccountId: fromAccount.id,
      toAccountId: toAccount.id,
      operationHash,
      payinTxHash,
      status: "pending",
    },
  };

  return renderHook(() =>
    useSwapTransactionStatusDisplayViewModel({
      params: { swapId: "swap-1" },
      transactionStatus,
      accounts: [fromAccount, toAccount],
      locale: "en",
      useReceiveAccountName: () => undefined,
    }),
  ).result.current;
}

describe("useSwapTransactionStatusDisplayViewModel explorer URL", () => {
  it("should link a pending perps withdraw to its payin on the Hyperliquid explorer", () => {
    const viewModel = renderDisplayViewModel({
      provider: "swapkit_hyperliquid",
      fromAccount: hypercoreAccount,
      toAccount: ethereumAccount,
      payinTxHash: "payin-hash",
    });

    expect(viewModel.explorerUrl).toBe("https://app.hyperliquid.xyz/explorer/tx/payin-hash");
  });

  it("should link a perps withdraw payout on the receiving currency explorer", () => {
    const viewModel = renderDisplayViewModel({
      provider: "swapkit_hyperliquid",
      fromAccount: hypercoreAccount,
      toAccount: ethereumAccount,
      operationHash: "payout-hash",
      payinTxHash: "payin-hash",
    });

    expect(viewModel.explorerUrl).toBe("https://ethereum.test/tx/payout-hash");
  });

  it("should link a payout synced on the receiving account on the receiving currency explorer", () => {
    const viewModel = renderDisplayViewModel({
      provider: "changelly",
      fromAccount: hypercoreAccount,
      toAccount: ethereumAccountWithPayout,
      operationHash: payoutHash,
    });

    expect(viewModel.explorerUrl).toBe(`https://ethereum.test/tx/${payoutHash}`);
  });

  it("should ignore the payin of a swap that is not a perps withdraw", () => {
    const viewModel = renderDisplayViewModel({
      provider: "changelly",
      fromAccount: ethereumAccount,
      toAccount: hypercoreAccount,
      payinTxHash: "payin-hash",
    });

    expect(viewModel.explorerUrl).toBeUndefined();
  });
});
