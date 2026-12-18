import { settingsAssetManagementInitialState } from "@domain/entity-settings-asset-management";
import React from "react";
import {
  cleanup,
  render as renderWithProviders,
  screen,
  waitFor,
  within,
  withFlagOverrides,
} from "tests/testSetup";
import { connectAccounts } from "~/config/account-data-setup";
import dbMiddleware from "~/renderer/middlewares/db";
import type { State } from "~/renderer/reducers";
import createStore from "~/state-manager/configureStore";
import { http, HttpResponse, server } from "tests/server";
import { useLocation, useNavigate } from "react-router";
import { setDrawer } from "~/renderer/drawers/Provider";
import { files } from "~/renderer/bridge";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { mockPayCardTransactions } from "@domain/api-card-management/mock/card-transactions";
import { track, trackPage } from "@shared/analytics";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/account-data/full-sync/syncLegacyAccount", () => ({
  syncLegacyAccount: () => Promise.resolve(),
}));

const mockedTrackScreen = jest.mocked(trackPage);

function render(ui: React.ReactElement, options: Parameters<typeof renderWithProviders>[1] = {}) {
  const store =
    options.store ??
    createStore({
      state: (options.initialState ?? {}) as State,
      dbMiddleware,
      fetchRemoteFlags: null,
    });
  connectAccounts(store);
  return renderWithProviders(ui, { ...options, store });
}
import { BTC_ACCOUNT, EMPTY_BTC_ACCOUNT } from "../../__mocks__/accounts.mock";
import { bitcoinCurrency, ethereumCurrency } from "../../__mocks__/useSelectAssetFlow.mock";
import { AFTER_ONBOARDING_STATE } from "~/renderer/reducers/settings";
import type { Account } from "@ledgerhq/types-live";
import History from "../index";
import {
  aliceContact,
  CONTACT_HISTORY_ID,
  CONTACT_HISTORY_NAME,
  createEthAccountWithContactTransfers,
  IN_FROM_CONTACT_OP_ID,
  OUT_TO_CONTACT_OP_ID,
  OUT_TO_OTHER_OP_ID,
} from "./contactHistory.fixtures";

const mockNavigate = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: jest.fn(() => mockNavigate),
}));

jest.mock("~/renderer/drawers/Provider", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  setDrawer: jest.fn(),
}));

jest.mock("@tanstack/react-virtual", () => ({
  ...jest.requireActual("@tanstack/react-virtual"),
  useVirtualizer: (opts: { count: number; estimateSize: (i: number) => number }) => {
    const items = Array.from({ length: opts.count }, (_, i) => {
      const size = opts.estimateSize(i);
      return { index: i, start: 0, end: size, size, key: i, lane: 0 };
    });
    return {
      getVirtualItems: () => items,
      getTotalSize: () => items.reduce((sum, item) => sum + item.size, 0),
      measureElement: () => {},
      scrollToIndex: () => {},
    };
  },
}));

const mockedExportOperations = jest.mocked(files.exportOperations);

const mockedUseNavigate = jest.mocked(useNavigate);

function LocationSearch() {
  const { search } = useLocation();
  return <output data-testid="history-location-search">{search}</output>;
}

describe("History integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseNavigate.mockReturnValue(mockNavigate);
  });

  afterEach(() => {
    cleanup();
  });

  function renderHistory(accounts: Account[] = [BTC_ACCOUNT], initialState = {}) {
    return render(<History />, {
      initialState: {
        accounts,
        settings: AFTER_ONBOARDING_STATE,
        ...initialState,
      },
    });
  }

  it("marks operations as seen when leaving the History page", () => {
    const { unmount, store } = render(<History />, {
      initialState: {
        accounts: [BTC_ACCOUNT],
        settings: AFTER_ONBOARDING_STATE,
        history: { lastSeenOperationDate: null },
      },
    });

    expect(store.getState().history.lastSeenOperationDate).toBeNull();

    unmount();

    expect(store.getState().history.lastSeenOperationDate).not.toBeNull();
  });

  it("does not mark crypto operations as seen when leaving card history", () => {
    const { unmount, store } = render(<History />, {
      initialRoute: "/history?tab=card",
      initialState: {
        accounts: [BTC_ACCOUNT],
        settings: AFTER_ONBOARDING_STATE,
        history: { lastSeenOperationDate: null },
        ...withFlagOverrides({ lwdPayTab: { enabled: true, params: { card_native: true } } }),
      },
    });

    unmount();

    expect(store.getState().history.lastSeenOperationDate).toBeNull();
  });

  it("should render the table header columns", async () => {
    renderHistory();

    await waitFor(() => {
      expect(screen.getByText("Type")).toBeVisible();
      expect(screen.getByText("Address")).toBeVisible();
      expect(screen.getByText("Amount")).toBeVisible();
      expect(screen.getByText("Value")).toBeVisible();
    });
  });

  it("should render operation rows from the account", async () => {
    renderHistory();

    await waitFor(() => {
      const table = screen.getByTestId("history-table-body");
      const operationRows = within(table).getAllByRole("button");
      expect(operationRows.length).toBeGreaterThan(0);
    });
  });

  it("should open operation details drawer when clicking a row", async () => {
    const { user } = renderHistory();

    await waitFor(() => {
      const table = screen.getByTestId("history-table-body");
      expect(within(table).getAllByRole("button").length).toBeGreaterThan(0);
    });

    const table = screen.getByTestId("history-table-body");
    const operationRows = within(table).getAllByRole("button");
    await user.click(operationRows[0]);

    expect(setDrawer).toHaveBeenCalled();
  });

  it("should render a pending section header when account has pending transactions", async () => {
    const pendingOp = {
      ...BTC_ACCOUNT.operations[0],
      id: "pending_op_1",
      hash: "pending_hash_1",
      blockHeight: null,
      date: new Date(),
    };

    const accountWithPending: Account = {
      ...BTC_ACCOUNT,
      pendingOperations: [pendingOp],
    };

    render(<History />, {
      initialState: {
        accounts: [accountWithPending],
        settings: AFTER_ONBOARDING_STATE,
      },
    });

    await waitFor(() => {
      expect(screen.getByText(/pending transaction/i)).toBeVisible();
    });
  });

  it("should render empty state when there are no transactions", async () => {
    render(<History />, {
      initialState: {
        accounts: [EMPTY_BTC_ACCOUNT],
        settings: AFTER_ONBOARDING_STATE,
      },
    });

    await waitFor(() => {
      expect(screen.getByText("No transactions yet")).toBeVisible();
    });

    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("toggles dust filtering from the actions menu", async () => {
    const { user, store } = renderHistory(
      [BTC_ACCOUNT],
      withFlagOverrides({ lwdDustFiltering: { enabled: true } }),
    );

    await user.click(await screen.findByTestId("history-actions-menu-button"));
    expect(await screen.findByText("Transactions below US$0.01 will be hidden.")).toBeVisible();
    await user.click(await screen.findByTestId("history-toggle-dust-filter-button"));

    expect(store.getState().settingsAssetManagement.hideSmallValueTokenOperations).toBe(true);
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "dust_filter",
      enabled: true,
    });
  });

  it("describes dust transactions as displayed when dust filtering is active", async () => {
    const { user } = renderHistory([BTC_ACCOUNT], {
      ...withFlagOverrides({ lwdDustFiltering: { enabled: true } }),
      settings: {
        ...AFTER_ONBOARDING_STATE,
      },
      settingsAssetManagement: {
        ...settingsAssetManagementInitialState,
        hideSmallValueTokenOperations: true,
      },
    });

    await user.click(await screen.findByTestId("history-actions-menu-button"));

    expect(await screen.findByText("Show dust transactions")).toBeVisible();
    expect(screen.getByText("Transactions below US$0.01 will be displayed.")).toBeVisible();
  });

  it("does not render the dust filtering action when the feature flag is disabled", async () => {
    const { user } = renderHistory();

    await user.click(await screen.findByTestId("history-actions-menu-button"));

    expect(screen.queryByTestId("history-toggle-dust-filter-button")).not.toBeInTheDocument();
  });

  it("should show the contact in the header and only that contact's send and receive rows", async () => {
    const account = createEthAccountWithContactTransfers();

    render(<History />, {
      initialRoute: `/history?contactId=${CONTACT_HISTORY_ID}`,
      initialState: {
        accounts: [account],
        settings: AFTER_ONBOARDING_STATE,
        contacts: { contacts: [aliceContact()] },
        ...withFlagOverrides({ lwdPayTab: { enabled: true } }),
      },
    });

    expect(await screen.findByTestId("history-contact-scope")).toHaveTextContent(
      CONTACT_HISTORY_NAME,
    );
    expect(screen.getByTestId(`history-operation-row-${OUT_TO_CONTACT_OP_ID}`)).toBeVisible();
    expect(screen.getByTestId(`history-operation-row-${IN_FROM_CONTACT_OP_ID}`)).toBeVisible();
    expect(
      screen.queryByTestId(`history-operation-row-${OUT_TO_OTHER_OP_ID}`),
    ).not.toBeInTheDocument();
  });

  it("should leave History unscoped when the contactId is unknown", async () => {
    const account = createEthAccountWithContactTransfers();

    render(<History />, {
      initialRoute: "/history?contactId=contact-missing",
      initialState: {
        accounts: [account],
        settings: AFTER_ONBOARDING_STATE,
        contacts: { contacts: [aliceContact()] },
        ...withFlagOverrides({ lwdPayTab: { enabled: true } }),
      },
    });

    await waitFor(() => {
      expect(screen.getByTestId(`history-operation-row-${OUT_TO_OTHER_OP_ID}`)).toBeVisible();
    });
    expect(screen.queryByTestId("history-contact-scope")).not.toBeInTheDocument();
  });

  it("should ignore the contactId scope when the lwdPayTab flag is disabled", async () => {
    const account = createEthAccountWithContactTransfers();

    render(<History />, {
      initialRoute: `/history?contactId=${CONTACT_HISTORY_ID}`,
      initialState: {
        accounts: [account],
        settings: AFTER_ONBOARDING_STATE,
        contacts: { contacts: [aliceContact()] },
      },
    });

    await waitFor(() => {
      expect(screen.getByTestId(`history-operation-row-${OUT_TO_OTHER_OP_ID}`)).toBeVisible();
    });
    expect(screen.getByTestId(`history-operation-row-${OUT_TO_CONTACT_OP_ID}`)).toBeVisible();
    expect(screen.getByTestId(`history-operation-row-${IN_FROM_CONTACT_OP_ID}`)).toBeVisible();
    expect(screen.queryByTestId("history-contact-scope")).not.toBeInTheDocument();
  });

  it("should show the empty state when the contact has no matching transactions", async () => {
    render(<History />, {
      initialRoute: `/history?contactId=${CONTACT_HISTORY_ID}`,
      initialState: {
        accounts: [EMPTY_BTC_ACCOUNT],
        settings: AFTER_ONBOARDING_STATE,
        contacts: { contacts: [aliceContact()] },
        ...withFlagOverrides({ lwdPayTab: { enabled: true } }),
      },
    });

    expect(await screen.findByText("No transactions yet")).toBeVisible();
    expect(screen.getByTestId("history-contact-scope")).toHaveTextContent(CONTACT_HISTORY_NAME);
    expect(screen.queryByTestId("history-table")).not.toBeInTheDocument();
    expect(screen.queryByTestId("history-type-switcher")).not.toBeInTheDocument();
  });

  function renderHistoryWithPayTab(initialRoute = "/history") {
    return render(
      <>
        <History />
        <LocationSearch />
      </>,
      {
        initialRoute,
        initialState: {
          accounts: [BTC_ACCOUNT],
          settings: AFTER_ONBOARDING_STATE,
          ...withFlagOverrides({ lwdPayTab: { enabled: true, params: { card_native: true } } }),
        },
      },
    );
  }

  it("should hide the crypto and card switcher when the pay tab is disabled", async () => {
    renderHistory();

    await waitFor(() => {
      expect(screen.getByTestId("history-table-body")).toBeVisible();
    });
    expect(screen.queryByTestId("history-type-switcher")).not.toBeInTheDocument();
  });

  it("should hide the crypto and card switcher when the card param is false", async () => {
    render(<History />, {
      initialState: {
        accounts: [BTC_ACCOUNT],
        settings: AFTER_ONBOARDING_STATE,
        ...withFlagOverrides({ lwdPayTab: { enabled: true, params: { card_native: false } } }),
      },
    });

    await waitFor(() => {
      expect(screen.getByTestId("history-table-body")).toBeVisible();
    });
    expect(screen.queryByTestId("history-type-switcher")).not.toBeInTheDocument();
  });

  it("should hide the crypto and card switcher when the card param is missing", async () => {
    render(<History />, {
      initialState: {
        accounts: [BTC_ACCOUNT],
        settings: AFTER_ONBOARDING_STATE,
        ...withFlagOverrides({ lwdPayTab: { enabled: true, params: { card_native: undefined } } }),
      },
    });

    await waitFor(() => {
      expect(screen.getByTestId("history-table-body")).toBeVisible();
    });
    expect(screen.queryByTestId("history-type-switcher")).not.toBeInTheDocument();
  });

  it("should show the crypto and card switcher when the pay tab is enabled", async () => {
    renderHistoryWithPayTab();

    expect(await screen.findByTestId("history-type-switcher")).toBeVisible();
    expect(screen.getByTestId("history-tab-crypto")).toBeVisible();
    expect(screen.getByTestId("history-tab-card")).toBeVisible();
    expect(screen.getByTestId("history-table-body")).toBeVisible();
  });

  it("should show the signed-out card history when the card tab is selected", async () => {
    renderHistoryWithPayTab("/history?tab=card");

    expect(screen.queryByTestId("history-card-scope")).not.toBeInTheDocument();
    expect(await screen.findByTestId("card-history-signed-out-state")).toBeVisible();
    expect(screen.getByText("Log in to see your card transactions")).toBeVisible();
    expect(screen.queryByTestId("history-table-body")).not.toBeInTheDocument();
    expect(screen.getByTestId("history-actions-menu-button")).toBeVisible();
  });

  it("should scope card history to the asset query param", async () => {
    server.use(
      http.get("*/v1/card/transactions", () => HttpResponse.json(mockPayCardTransactions())),
    );

    render(<History />, {
      initialRoute: "/history?tab=card&asset=btc",
      initialState: {
        accounts: [BTC_ACCOUNT],
        settings: AFTER_ONBOARDING_STATE,
        payCardAuth: { hasCard: true, pendingLoginType: null, status: "signedIn" },
        ...withFlagOverrides({ lwdPayTab: { enabled: true, params: { card_native: true } } }),
      },
    });

    expect(screen.getByText("Card · Bitcoin")).toBeVisible();
    expect(await screen.findByText("STARBUCKS")).toBeVisible();
    expect(screen.getByText("ATM WITHDRAWAL")).toBeVisible();
    expect(screen.queryByText("NETFLIX.COM")).not.toBeInTheDocument();
    expect(screen.getByText("Cashback")).toBeVisible();
    expect(screen.queryByTestId("history-type-switcher")).not.toBeInTheDocument();
  });

  it("should not track OperationList when opening card history", async () => {
    renderHistoryWithPayTab("/history?tab=card");

    expect(await screen.findByTestId("card-history-signed-out-state")).toBeVisible();
    expect(mockedTrackScreen).not.toHaveBeenCalledWith(
      expect.objectContaining({ category: "OperationList" }),
      expect.anything(),
    );
  });

  it("should track OperationList with the number of operations, not virtualizer rows", async () => {
    renderHistory();

    const operationRows = await screen.findAllByTestId(/history-operation-row-/);
    expect(mockedTrackScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "OperationList",
        props: expect.objectContaining({ operationsCount: operationRows.length }),
      }),
      expect.anything(),
    );
  });

  it("should switch from crypto history to signed-out card history", async () => {
    const { user } = renderHistoryWithPayTab();

    expect(await screen.findByTestId("history-table-body")).toBeVisible();

    await user.click(screen.getByTestId("history-tab-card"));

    expect(await screen.findByTestId("card-history-signed-out-state")).toBeVisible();
    expect(screen.queryByTestId("history-table-body")).not.toBeInTheDocument();
    expect(screen.getByTestId("history-location-search")).toHaveTextContent("?tab=card");

    await user.click(screen.getByTestId("history-tab-crypto"));

    expect(await screen.findByTestId("history-table-body")).toBeVisible();
    expect(screen.getByTestId("history-location-search")).toBeEmptyDOMElement();
  });
});

describe("History export dialog integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedExportOperations.mockResolvedValue("saved");
    mockedUseNavigate.mockReturnValue(mockNavigate);
  });

  afterEach(() => {
    cleanup();
  });

  const LIGHT_BTC_ACCOUNT = genAccount("bitcoin-1", {
    currency: bitcoinCurrency,
    operationsSize: 1,
  });
  const LIGHT_ETH_ACCOUNT = genAccount("ethereum-1", {
    currency: ethereumCurrency,
    operationsSize: 1,
  });

  function renderHistoryWithAccounts() {
    return render(<History />, {
      initialState: {
        accounts: [LIGHT_BTC_ACCOUNT, LIGHT_ETH_ACCOUNT],
        settings: AFTER_ONBOARDING_STATE,
      },
    });
  }

  async function openExportDialog(user: ReturnType<typeof renderHistoryWithAccounts>["user"]) {
    const menuButton = await screen.findByTestId("history-actions-menu-button");
    await user.click(menuButton);
    const exportButton = await screen.findByTestId("history-export-csv-button");
    await user.click(exportButton);
    return within(await screen.findByRole("dialog"));
  }

  async function selectAllAndExport(
    user: ReturnType<typeof renderHistoryWithAccounts>["user"],
    dialog: ReturnType<typeof within>,
  ) {
    await user.click(dialog.getByText(/select all/i));
    const exportButton = dialog.getByRole("button", {
      name: /export history/i,
    });
    await waitFor(() => expect(exportButton).toBeEnabled());
    await user.click(exportButton);
  }

  it("should open dialog, list accounts, and toggle selection", async () => {
    const { user } = renderHistoryWithAccounts();
    const dialog = await openExportDialog(user);

    expect(dialog.getByText(/Bitcoin/)).toBeVisible();
    expect(dialog.getByText(/Ethereum/)).toBeVisible();

    const exportButton = dialog.getByRole("button", {
      name: /export history/i,
    });
    expect(exportButton).toBeDisabled();

    await user.click(dialog.getByText(/select all/i));
    expect(exportButton).toBeEnabled();
    expect(dialog.getByText(/deselect all/i)).toBeVisible();

    await user.click(dialog.getByText(/deselect all/i));
    expect(exportButton).toBeDisabled();

    await user.click(dialog.getByText(/Bitcoin/));
    expect(exportButton).toBeEnabled();

    await user.click(dialog.getByText(/Bitcoin/));
    expect(exportButton).toBeDisabled();

    await user.keyboard("{Escape}");
  });

  it("should export selected accounts and show success scene", async () => {
    const { user } = renderHistoryWithAccounts();
    const dialog = await openExportDialog(user);

    await selectAllAndExport(user, dialog);

    expect(await screen.findByTestId("history-export-success-title")).toBeVisible();
    expect(mockedExportOperations).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          defaultPath: expect.stringMatching(/^ledgerwallet-operations-.+\.csv$/),
        }),
      }),
      expect.stringMatching(/^Operation Date,Status,Currency Ticker,/),
    );
    await user.click(screen.getByRole("button", { name: /done/i }));
  });

  it("should stay on export scene when user cancels save dialog", async () => {
    const { user } = renderHistoryWithAccounts();
    const dialog = await openExportDialog(user);

    mockedExportOperations.mockResolvedValue("canceled");
    await selectAllAndExport(user, dialog);

    expect(screen.queryByTestId("history-export-success-title")).not.toBeInTheDocument();
    expect(screen.getByTestId("history-export-dialog")).toBeVisible();

    await user.keyboard("{Escape}");
  });

  it("should show error scene on export failure and allow retry", async () => {
    const { user } = renderHistoryWithAccounts();
    const dialog = await openExportDialog(user);

    mockedExportOperations.mockResolvedValue("failed");
    await selectAllAndExport(user, dialog);

    await waitFor(() => expect(screen.getByTestId("history-export-error-title")).toBeVisible(), {
      timeout: 10000,
    });

    await user.click(screen.getByRole("button", { name: /try again/i }));

    await waitFor(() => expect(screen.getByTestId("history-export-dialog")).toBeVisible(), {
      timeout: 10000,
    });
    expect(screen.queryByTestId("history-export-error-title")).not.toBeInTheDocument();
  }, 30000);
});
