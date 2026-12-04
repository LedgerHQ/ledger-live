import { mockReceiveFamilyConfigInput } from "@features/flow-receive/types.mock";
import { getXrpEnabledTokenStandards } from "@ledgerhq/live-common/families/xrp/config";
import { receiveAddressConfig } from "../receiveAddressConfig";

jest.mock("@ledgerhq/live-common/families/xrp/config", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/xrp/config"),
  getXrpEnabledTokenStandards: jest.fn(),
}));

const mockGetXrpEnabledTokenStandards = jest.mocked(getXrpEnabledTokenStandards);
const XRP = { id: "ripple", type: "CryptoCurrency" } as const;
const XRP_TOKEN = { id: "ripple/iou/rlusd", type: "TokenCurrency" } as const;

describe("xrp receiveAddressConfig", () => {
  beforeEach(() => mockGetXrpEnabledTokenStandards.mockReturnValue(["iou"]));

  it("should show the add token notice when receiving XRP with tokens enabled", () => {
    expect(receiveAddressConfig(mockReceiveFamilyConfigInput({ asset: XRP }))).toEqual({
      notices: ["xrpAddToken"],
    });
  });

  it("should not show the add token notice when tokens are disabled", () => {
    mockGetXrpEnabledTokenStandards.mockReturnValue([]);

    expect(receiveAddressConfig(mockReceiveFamilyConfigInput({ asset: XRP }))).toEqual({});
  });

  it("should not show the add token notice when receiving a token", () => {
    expect(receiveAddressConfig(mockReceiveFamilyConfigInput({ asset: XRP_TOKEN }))).toEqual({});
  });
});
