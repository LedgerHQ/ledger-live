import { getXrpEnabledTokenStandards } from "@ledgerhq/live-common/families/xrp/config";
import getAssetTagI18nKey from "../getAssetTagI18nKey";
import isTransferDisabled from "../isTransferDisabled";
import {
  XRP_ACCOUNT,
  XRP_IOU_TOKEN_ACCOUNT,
  makeFrozenTokenAccount,
} from "../__mocks__/account.mock";

jest.mock("@ledgerhq/live-common/families/xrp/config", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/xrp/config"),
  getXrpEnabledTokenStandards: jest.fn(),
}));

const frozenTokenAccount = makeFrozenTokenAccount(XRP_IOU_TOKEN_ACCOUNT);

describe("XRP frozen token slots", () => {
  beforeEach(() => {
    jest.mocked(getXrpEnabledTokenStandards).mockReturnValue(["iou", "mpt"]);
  });

  it("disables transfers of a frozen token only", () => {
    expect(isTransferDisabled(frozenTokenAccount, XRP_ACCOUNT)).toBe(true);
    expect(isTransferDisabled(XRP_IOU_TOKEN_ACCOUNT, XRP_ACCOUNT)).toBe(false);
    expect(isTransferDisabled(XRP_ACCOUNT, null)).toBe(false);
  });

  it("tags a frozen token only", () => {
    expect(getAssetTagI18nKey(frozenTokenAccount, XRP_ACCOUNT)).toBe("xrp.manageAssets.frozenTag");
    expect(getAssetTagI18nKey(XRP_IOU_TOKEN_ACCOUNT, XRP_ACCOUNT)).toBeUndefined();
  });
});
