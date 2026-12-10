import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { render, screen } from "tests/testSetup";
import Box from "~/renderer/components/Box";
import useBuyDeviceDialog from "../hooks/useBuyDeviceDialog";
import BuyDevice from "..";
import { t } from "~/renderer/i18n/init";

const mockConnect = jest.fn();
const mockBuyDevice = jest.fn();

jest.mock("LLD/hooks/useLazyOnboardingActions", () => ({
  useLazyOnboardingActions: () => ({
    handleConnect: mockConnect,
    handleBuyDevice: mockBuyDevice,
  }),
}));

const Setup = () => {
  const { handleOpen } = useBuyDeviceDialog();
  return (
    <Box>
      <Button onClick={handleOpen}>OPEN</Button>
      <BuyDevice />
    </Box>
  );
};

const copy = {
  title: t("buyDeviceModal.title"),
  connect: t("buyDeviceModal.connectCTA"),
  buy: t("buyDeviceModal.buyCTA"),
};

describe("Buy Device Dialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("displays dialog correctly", async () => {
    const { user } = render(<Setup />);

    const button = screen.getByRole("button", { name: "OPEN" });
    await user.click(button);

    expect(screen.getByText(copy.title)).toBeVisible();

    const connectButton = screen.getByRole("button", { name: copy.connect });
    expect(connectButton).toBeVisible();

    const buyDeviceButton = screen.getByRole("button", { name: copy.buy });
    expect(buyDeviceButton).toBeVisible();
  });

  it("when connect button clicked it calls connect action", async () => {
    const { user } = render(<Setup />);

    const button = screen.getByRole("button", { name: "OPEN" });
    await user.click(button);

    expect(screen.getByText(copy.title)).toBeVisible();

    const connectButton = screen.getByRole("button", { name: copy.connect });
    expect(connectButton).toBeVisible();

    await user.click(connectButton);
    expect(mockConnect).toHaveBeenCalled();
    expect(screen.queryByText(copy.title)).toBeNull();
  });

  it("when buy device button clicked it calls buy device action", async () => {
    const { user } = render(<Setup />);

    const button = screen.getByRole("button", { name: "OPEN" });
    await user.click(button);

    expect(screen.getByText(copy.title)).toBeVisible();

    const buyDeviceButton = screen.getByRole("button", { name: copy.buy });
    expect(buyDeviceButton).toBeVisible();

    await user.click(buyDeviceButton);
    expect(mockBuyDevice).toHaveBeenCalled();
    expect(screen.queryByText(copy.title)).toBeNull();
  });
});
