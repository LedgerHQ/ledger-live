import React, { useEffect } from "react";
import { act, render, screen, waitFor } from "tests/testSetup";
import { OperationDetailsOperationNotFound } from "@features/platform-wallet-api-operation-details";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { addPendingOperation } from "@ledgerhq/live-common/account/index";
import {
  getWalletApiIdFromAccountId,
  setWalletApiIdForAccountId,
} from "@ledgerhq/live-common/wallet-api/converters";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import type { Account, Operation, OperationType } from "@ledgerhq/types-live";
import { updateAccountWithUpdater } from "~/renderer/actions/accounts";
import Drawer from "~/renderer/drawers/Drawer";
import { importLLDCoinFamily } from "~/renderer/families";
import { useOperationDetailsHandlers } from "../hooks/useOperationDetailsHandlers";

const DEPOSIT_HASH = "0x5c504ed432cb51138bcf09aa5e8a410dd4a1e204ef84bfed1be16dfba1b22060";

const account = genAccount("earn-deposit-account", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 3,
});

function deposit(type: OperationType, blockHeight: number | null): Operation {
  return {
    ...account.operations[0],
    id: `${account.id}-${DEPOSIT_HASH}-${type}`,
    hash: DEPOSIT_HASH,
    type,
    blockHeight,
  };
}

const liveApp: { handlers?: WalletAPICustomHandlers } = {};

async function openOperationDetails(transactionHash: string) {
  await liveApp.handlers?.["custom.openOperationDetails"](
    { params: { accountId: getWalletApiIdFromAccountId(account.id), transactionHash } } as never,
    {} as never,
    {} as never,
  );
}

function EarnLiveAppHost() {
  const handlers = useOperationDetailsHandlers();
  useEffect(() => {
    liveApp.handlers = handlers;
  }, [handlers]);
  return <Drawer />;
}

function renderEarnLiveApp(accounts: Account[] = [account]) {
  return render(<EarnLiveAppHost />, { initialState: { accounts } });
}

beforeAll(async () => {
  await importLLDCoinFamily("evm");
});

beforeEach(() => {
  setWalletApiIdForAccountId(account.id);
  // The drawer renders in a portal on the app's #modals node.
  const modals = document.createElement("div");
  modals.id = "modals";
  document.body.appendChild(modals);
});

afterEach(() => {
  document.getElementById("modals")?.remove();
});

describe("custom.openOperationDetails", () => {
  it("should open the drawer of the confirmed operation with the hash", async () => {
    renderEarnLiveApp([{ ...account, operations: [deposit("OUT", 100), ...account.operations] }]);

    await act(() => openOperationDetails(DEPOSIT_HASH));

    expect(await screen.findByTestId("operation-id")).toHaveTextContent(DEPOSIT_HASH);
    expect(screen.getByTestId("status-drawer")).toHaveTextContent(/^Confirmed/);
  });

  it("should open the pending operation of a broadcast that has not re-rendered yet", async () => {
    const { store } = renderEarnLiveApp();

    store.dispatch(
      updateAccountWithUpdater(account.id, current =>
        addPendingOperation(current, deposit("OUT", null)),
      ),
    );
    await act(() => openOperationDetails(DEPOSIT_HASH));

    expect(await screen.findByTestId("operation-id")).toHaveTextContent(DEPOSIT_HASH);
    expect(screen.getByTestId("status-drawer")).toHaveTextContent("Not confirmed");
  });

  it("should keep the details open when the sync confirms the deposit with another operation id", async () => {
    const pendingOut = deposit("OUT", null);
    const { store } = renderEarnLiveApp([{ ...account, pendingOperations: [pendingOut] }]);
    await act(() => openOperationDetails(DEPOSIT_HASH));
    expect(await screen.findByTestId("status-drawer")).toHaveTextContent("Not confirmed");

    act(() => {
      store.dispatch(
        updateAccountWithUpdater(account.id, current => ({
          ...current,
          operations: [deposit("FEES", 100), ...current.operations],
          pendingOperations: [],
        })),
      );
    });

    await waitFor(() =>
      expect(screen.getByTestId("status-drawer")).toHaveTextContent(/^Confirmed/),
    );
    expect(screen.getByTestId("operation-id")).toHaveTextContent(DEPOSIT_HASH);
  });

  it("should reject with OperationDetailsOperationNotFound and open nothing for an unknown hash", async () => {
    renderEarnLiveApp();

    await expect(openOperationDetails(DEPOSIT_HASH)).rejects.toMatchObject({
      name: OperationDetailsOperationNotFound.name,
    });
    expect(screen.queryByTestId("operation-id")).not.toBeInTheDocument();
  });
});
