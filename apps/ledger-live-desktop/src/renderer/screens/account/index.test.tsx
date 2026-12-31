import React from "react";
import { render, screen } from "tests/testSetup";
import { genAccount } from "@ledgerhq/live-common/mock/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { useLLDCoinFamily } from "~/renderer/families";
import { computeAccountAlias } from "@domain/entity-account-alias";
import { parseAnyAccountId } from "@domain/entity-account";
import { getAccountUrl } from "~/renderer/utils";
import { genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import AccountPageWrapper from "./index";

jest.mock("~/renderer/families");
const mockFamily = jest.mocked(useLLDCoinFamily);

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useParams: jest.fn(),
}));
const { useParams } = jest.requireMock("react-router");

jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridgeOrNull: jest.fn(() => ({ isAccountEmpty: () => false })),
}));

jest.mock("./hooks/useAccountBackNavigation", () => ({
  useAccountBackNavigation: () => ({ showBackButton: false, navigateBack: jest.fn() }),
}));

jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  SyncOneAccountOnMount: () => null,
}));

// Heavy children unrelated to the family-slot logic under test.
jest.mock("@shared/analytics-react", () => ({
  ...jest.requireActual("@shared/analytics-react"),
  TrackScreen: () => null,
}));
jest.mock("./AccountHeaderRow", () => () => <div data-testid="account-header-row" />);
jest.mock("./AccountHeaderActions", () => () => null);
jest.mock("./AccountWarningBanner", () => ({
  AccountWarningBanner: () => null,
  AccountWarningCustomBanner: () => null,
}));
jest.mock("./BalanceSummary", () => () => <div data-testid="balance-summary" />);
jest.mock("./TokensList", () => () => null);
jest.mock("./EmptyStateAccount", () => () => null);
jest.mock("~/renderer/screens/account/AccountStakeBanner", () => ({
  AccountStakeBanner: () => null,
}));
jest.mock("~/renderer/components/OperationsList", () => () => <div data-testid="ops-list" />);

const currency = getCryptoCurrencyById("bitcoin");
const account = genAccount("test-account-btc", { currency, operationsSize: 1 });
const stub = (testId: string) => () => <div data-testid={testId} />;

beforeEach(() => {
  jest.clearAllMocks();
  useParams.mockReturnValue({ id: account.id, parentId: undefined, "*": undefined });
});

describe("AccountPage — useLLDCoinFamily slots", () => {
  it("renders AccountBodyHeader and AccountSubHeader stubs when family provides them", () => {
    mockFamily.mockReturnValue({
      AccountBodyHeader: stub("body-header"),
      AccountSubHeader: stub("sub-header"),
    } as never);

    render(<AccountPageWrapper />, {
      initialState: { accounts: [account] },
    });

    expect(screen.getByTestId("body-header")).toBeInTheDocument();
    expect(screen.getByTestId("sub-header")).toBeInTheDocument();
  });

  it("does not render AccountBodyHeader or AccountSubHeader when family returns empty object", () => {
    mockFamily.mockReturnValue({} as never);

    render(<AccountPageWrapper />, {
      initialState: { accounts: [account] },
    });

    expect(screen.queryByTestId("body-header")).not.toBeInTheDocument();
    expect(screen.queryByTestId("sub-header")).not.toBeInTheDocument();
  });
});

describe("AccountPage — aliased route params", () => {
  beforeEach(() => {
    mockFamily.mockReturnValue({} as never);
  });

  it("renders the account the route alias points to", () => {
    useParams.mockReturnValue({
      id: computeAccountAlias(parseAnyAccountId(account.id)),
      parentId: undefined,
      "*": undefined,
    });

    render(<AccountPageWrapper />, {
      initialState: { accounts: [account] },
    });

    expect(screen.getByTestId("balance-summary")).toBeInTheDocument();
  });

  it("keeps the account id out of the url getAccountUrl builds for it", () => {
    expect(getAccountUrl(account.id)).not.toContain(account.id);
  });

  it("falls back to the accounts list when the alias is unknown", () => {
    useParams.mockReturnValue({
      id: computeAccountAlias(parseAnyAccountId("js:2:bitcoin:not-an-account:segwit")),
      parentId: undefined,
      "*": undefined,
    });

    render(<AccountPageWrapper />, {
      initialState: { accounts: [account] },
    });

    expect(screen.queryByTestId("balance-summary")).not.toBeInTheDocument();
  });
});

describe("AccountPage — geo restriction banner", () => {
  const GEO_BANNER = "account-geo-restriction-geoRestricted";
  const restricted = { ready: false, reason: "geoRestricted" } as const;

  beforeEach(() => {
    mockFamily.mockReturnValue({} as never);
  });

  it("shows the banner with the cached balance for a restricted account", () => {
    render(<AccountPageWrapper />, {
      initialState: { accounts: [{ ...account, readiness: restricted }] },
    });

    expect(screen.getByTestId(GEO_BANNER)).toBeInTheDocument();
    expect(screen.getByText("Limited availability")).toBeInTheDocument();
    expect(screen.getByTestId("balance-summary")).toBeInTheDocument();
  });

  it.each([
    ["ready", { ready: true }],
    ["without readiness", undefined],
    ["waiting for activation", { ready: false, reason: "activationRequired" }],
  ])("does not show the banner for an account %s", (_label, readiness) => {
    render(<AccountPageWrapper />, {
      initialState: { accounts: [{ ...account, readiness }] },
    });

    expect(screen.getByTestId("balance-summary")).toBeInTheDocument();
    expect(screen.queryByTestId(GEO_BANNER)).not.toBeInTheDocument();
  });

  it("shows the banner on a token account of a restricted parent", () => {
    const parent = genAccount("test-account-eth", {
      currency: getCryptoCurrencyById("ethereum"),
      operationsSize: 1,
      subAccountsCount: 0,
    });
    const tokenAccount = genTokenAccount(0, parent, usdcToken);
    useParams.mockReturnValue({ id: tokenAccount.id, parentId: parent.id, "*": undefined });

    render(<AccountPageWrapper />, {
      initialState: {
        accounts: [{ ...parent, subAccounts: [tokenAccount], readiness: restricted }],
      },
    });

    expect(screen.getByTestId(GEO_BANNER)).toBeInTheDocument();
  });
});
