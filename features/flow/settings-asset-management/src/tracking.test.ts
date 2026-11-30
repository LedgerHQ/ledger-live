import { track } from "@shared/analytics";
import {
  getAssetManagementStateEvents,
  trackAssetManagementToggle,
  trackManageHiddenTokens,
} from "./tracking";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

beforeEach(() => jest.mocked(track).mockClear());

describe("getAssetManagementStateEvents", () => {
  it("names the toggles and hidden tokens list states on desktop", () => {
    expect(
      getAssetManagementStateEvents(
        {
          hideEmptyTokenAccounts: true,
          filterTokenOperationsZeroAmount: false,
          isHiddenTokensOpen: true,
        },
        "desktop",
      ),
    ).toEqual([
      { id: "hideEmptyTokenAccounts", event: "hideEmptyTokenAccountsEnabled" },
      { id: "filterTokenOperationsZeroAmount", event: "filterTokenOperationsZeroAmountDisabled" },
      { id: "hiddenTokens", event: "BlacklistedTokens dropdown", properties: { opened: true } },
    ]);
    expect(
      getAssetManagementStateEvents(
        {
          hideEmptyTokenAccounts: false,
          filterTokenOperationsZeroAmount: true,
          isHiddenTokensOpen: false,
        },
        "desktop",
      ),
    ).toEqual([
      { id: "hideEmptyTokenAccounts", event: "hideEmptyTokenAccountsDisabled" },
      { id: "filterTokenOperationsZeroAmount", event: "filterTokenOperationsZeroAmountEnabled" },
      { id: "hiddenTokens", event: "BlacklistedTokens dropdown", properties: { opened: false } },
    ]);
  });

  it("sends nothing on mobile, which never sent these events", () => {
    expect(
      getAssetManagementStateEvents(
        {
          hideEmptyTokenAccounts: true,
          filterTokenOperationsZeroAmount: true,
          isHiddenTokensOpen: true,
        },
        "mobile",
      ),
    ).toEqual([]);
  });
});

describe("trackAssetManagementToggle", () => {
  it.each([
    ["hideEmptyTokenAccounts", "hide empty token accounts"],
    ["filterTokenOperationsZeroAmount", "hide zero value token transactions"],
  ] as const)("sends the %s toggle on mobile", (key, toggle) => {
    trackAssetManagementToggle(key, true, "mobile");

    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "toggle_clicked",
        { toggle, enabled: true, page: "Page Settings Asset Management" },
        { mandatory: false },
      ],
    ]);
  });

  it("sends nothing on desktop", () => {
    trackAssetManagementToggle("hideEmptyTokenAccounts", true, "desktop");

    expect(track).not.toHaveBeenCalled();
  });
});

describe("trackManageHiddenTokens", () => {
  it("sends button_clicked on mobile", () => {
    trackManageHiddenTokens("mobile");

    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "button_clicked",
        { button: "manage hidden tokens", page: "Page Settings Asset Management" },
      ],
    ]);
  });

  it("sends nothing on desktop", () => {
    trackManageHiddenTokens("desktop");

    expect(track).not.toHaveBeenCalled();
  });
});
