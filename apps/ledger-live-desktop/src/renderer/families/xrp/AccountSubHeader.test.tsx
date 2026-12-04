import React from "react";
import { render, screen } from "tests/testSetup";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import AccountSubHeader from "./AccountSubHeader";
import { XRP_ACCOUNT, XRP_IOU_TOKEN_ACCOUNT, makeXrpTokenAccount } from "./__mocks__/account.mock";

jest.mock("@ledgerhq/live-common/families/xrp/config", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/xrp/config"),
  getXrpEnabledTokenStandards: () => ["iou", "mpt"],
}));

jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));

describe("xrp AccountSubHeader", () => {
  it("shows the frozen banner on a frozen token page", () => {
    render(
      <AccountSubHeader
        account={makeXrpTokenAccount({ isLocked: true })}
        parentAccount={XRP_ACCOUNT}
      />,
    );

    expect(screen.getByText("RLUSD has been frozen")).toBeVisible();
    expect(
      screen.getByText(
        "The issuer has frozen this asset. You can't use or transfer it until the freeze is lifted.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Learn more" })).toBeVisible();
  });

  it("opens the XRP support article from Learn more", async () => {
    const { user } = render(
      <AccountSubHeader
        account={makeXrpTokenAccount({ isLocked: true })}
        parentAccount={XRP_ACCOUNT}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Learn more" }));

    expect(openURL).toHaveBeenCalledWith(urls.xrp.learnMore);
  });

  it("shows nothing on an unfrozen token page", () => {
    render(<AccountSubHeader account={XRP_IOU_TOKEN_ACCOUNT} parentAccount={XRP_ACCOUNT} />);

    expect(screen.queryByTestId("xrp-frozen-tokens-banner")).not.toBeInTheDocument();
  });

  it("shows the frozen banner on the XRP account page when one of its tokens is frozen", () => {
    const account = {
      ...XRP_ACCOUNT,
      subAccounts: [XRP_IOU_TOKEN_ACCOUNT, makeXrpTokenAccount({ isLocked: true })],
    };
    render(<AccountSubHeader account={account} parentAccount={null} />);

    expect(screen.getByTestId("xrp-frozen-tokens-banner")).toBeVisible();
  });

  it("shows nothing on the XRP account page", () => {
    render(<AccountSubHeader account={XRP_ACCOUNT} parentAccount={null} />);

    expect(screen.queryByTestId("xrp-frozen-tokens-banner")).not.toBeInTheDocument();
  });
});
