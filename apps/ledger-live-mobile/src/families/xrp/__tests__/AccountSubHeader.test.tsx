import React from "react";
import { Linking } from "react-native";
import { getXrpEnabledTokenStandards } from "@ledgerhq/live-common/families/xrp/config";
import { render, screen } from "@tests/test-renderer";
import AccountSubHeader from "../AccountSubHeader";
import {
  XRP_ACCOUNT,
  XRP_IOU_TOKEN_ACCOUNT,
  XRP_MPT_TOKEN_ACCOUNT,
  makeFrozenTokenAccount,
} from "../__mocks__/account.mock";

jest.mock("@ledgerhq/live-common/families/xrp/config", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/xrp/config"),
  getXrpEnabledTokenStandards: jest.fn(),
}));

const FROZEN_IOU = makeFrozenTokenAccount(XRP_IOU_TOKEN_ACCOUNT);
const FROZEN_MPT = makeFrozenTokenAccount(XRP_MPT_TOKEN_ACCOUNT);

describe("xrp AccountSubHeader", () => {
  beforeEach(() => {
    jest.mocked(getXrpEnabledTokenStandards).mockReturnValue(["iou", "mpt"]);
  });

  it("shows the frozen banner on a frozen token page", () => {
    render(<AccountSubHeader account={FROZEN_IOU} parentAccount={XRP_ACCOUNT} />);

    expect(screen.getByText("RLUSD has been frozen")).toBeVisible();
    expect(
      screen.getByText(
        "The issuer has frozen this asset. You can't use or transfer it until the freeze is lifted.",
      ),
    ).toBeVisible();
  });

  it("lists only the frozen tokens on the XRP account page", () => {
    const account = { ...XRP_ACCOUNT, subAccounts: [FROZEN_IOU, XRP_MPT_TOKEN_ACCOUNT] };

    render(<AccountSubHeader account={account} />);

    expect(screen.getByText("RLUSD has been frozen")).toBeVisible();
  });

  it("uses the plural text when several tokens are frozen", () => {
    const account = { ...XRP_ACCOUNT, subAccounts: [FROZEN_IOU, FROZEN_MPT] };

    render(<AccountSubHeader account={account} />);

    expect(screen.getByText("RLUSD, TMPT have been frozen")).toBeVisible();
    expect(
      screen.getByText(
        "The issuers have frozen these assets. You can't use or transfer them until the freeze is lifted.",
      ),
    ).toBeVisible();
  });

  it("opens the XRP support article from Learn more", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const { user } = render(<AccountSubHeader account={FROZEN_IOU} parentAccount={XRP_ACCOUNT} />);

    await user.press(screen.getByText("Learn more"));

    expect(openURL).toHaveBeenCalledWith(
      expect.stringContaining("support.ledger.com/article/115005177349-zd"),
    );
  });

  it("shows nothing on an unfrozen token page", () => {
    render(<AccountSubHeader account={XRP_IOU_TOKEN_ACCOUNT} parentAccount={XRP_ACCOUNT} />);

    expect(screen.queryByTestId("xrp-frozen-tokens-banner")).toBeNull();
  });

  it("shows nothing while no token standard is enabled", () => {
    jest.mocked(getXrpEnabledTokenStandards).mockReturnValue([]);

    render(<AccountSubHeader account={FROZEN_IOU} parentAccount={XRP_ACCOUNT} />);

    expect(screen.queryByTestId("xrp-frozen-tokens-banner")).toBeNull();
  });
});
