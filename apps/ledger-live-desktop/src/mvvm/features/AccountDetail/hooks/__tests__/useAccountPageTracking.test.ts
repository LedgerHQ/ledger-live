import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { resetTrackingPages, trackPage } from "@shared/analytics";
import { accountModelState, accountTarget } from "tests/accountModelState";
import { renderHook } from "tests/testSetup";
import { ACCOUNT_DETAIL_OPERATIONS_QUERY } from "../useAccountReads";
import { useAccountPageTracking } from "../useAccountPageTracking";

jest.mock("@shared/analytics", () => {
  const actual = jest.requireActual("@shared/analytics");
  return { ...actual, trackPage: jest.fn(actual.trackPage) };
});

const mockTrackPage = jest.mocked(trackPage);

const btcAccount = genAccount("page-tracking-btc", {
  currency: getCryptoCurrencyById("bitcoin"),
  operationsSize: 3,
});
const btcTarget = accountTarget(btcAccount);

const renderTracking = async () =>
  renderHook(() => useAccountPageTracking(btcTarget), {
    initialState: await accountModelState([btcAccount], {
      operationsQuery: ACCOUNT_DETAIL_OPERATIONS_QUERY,
    }),
  });

const accountPageProps = () => {
  const [{ props }] = mockTrackPage.mock.calls.find(([{ category }]) => category === "Account")!;
  return props;
};

describe("useAccountPageTracking", () => {
  beforeEach(() => {
    resetTrackingPages();
    mockTrackPage.mockClear();
  });

  it("reports the page the user comes from after Portfolio → Asset → Account", async () => {
    const routes = { updateRoutes: true, refreshSource: true };
    trackPage({ category: "Portfolio" }, routes);
    trackPage({ category: "Asset" }, routes);
    mockTrackPage.mockClear();

    await renderTracking();

    expect(accountPageProps()).toMatchObject({ source: "Asset" });
  });

  it("leaves the source out on a first page", async () => {
    await renderTracking();

    expect(accountPageProps()).not.toHaveProperty("source");
  });

  it("reports the operations count of the model, not only the page it holds", async () => {
    await renderTracking();

    expect(accountPageProps()).toMatchObject({ operationsCount: btcAccount.operationsCount });
  });

  it("waits for the model to hold the account before reporting the page", async () => {
    renderHook(() => useAccountPageTracking(btcTarget));

    expect(mockTrackPage.mock.calls.filter(([{ category }]) => category === "Account")).toEqual([]);
  });
});
