import { track } from "@shared/analytics";
import { trackAssetManagementToggle, trackManageHiddenTokens } from "./tracking";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

beforeEach(() => jest.mocked(track).mockClear());

describe("trackAssetManagementToggle", () => {
  it.each([
    ["hideEmptyTokenAccounts", "hide empty token accounts"],
    ["filterTokenOperationsZeroAmount", "hide zero value token transactions"],
  ] as const)("sends the %s toggle", (key, toggle) => {
    trackAssetManagementToggle(key, true);

    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "toggle_clicked",
        { toggle, enabled: true, page: "Page Settings Asset Management" },
        { mandatory: false },
      ],
    ]);
  });
});

describe("trackManageHiddenTokens", () => {
  it("sends button_clicked", () => {
    trackManageHiddenTokens();

    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "button_clicked",
        { button: "manage hidden tokens", page: "Page Settings Asset Management" },
      ],
    ]);
  });
});
