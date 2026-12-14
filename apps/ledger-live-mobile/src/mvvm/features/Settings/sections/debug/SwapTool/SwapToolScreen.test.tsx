import React from "react";
import Config from "react-native-config";
import { render, screen } from "@tests/test-renderer";
import { SwapToolScreen } from "./SwapToolScreen";

describe("SwapToolScreen", () => {
  beforeEach(() => {
    Config.SWAP_DISABLED_PROVIDERS = "";
  });

  it("stores the providers the user turns off, and turns them on again", async () => {
    const { user } = render(<SwapToolScreen />);

    await user.press(screen.getByText("Disable Changelly"));
    await user.press(screen.getByText("Disable CIC"));
    expect(Config.SWAP_DISABLED_PROVIDERS).toBe("changelly,cic");

    await user.press(screen.getByText("Disable Changelly"));
    expect(Config.SWAP_DISABLED_PROVIDERS).toBe("cic");
  });

  it("keeps the providers already turned off when it opens", async () => {
    Config.SWAP_DISABLED_PROVIDERS = "cic";
    const { user } = render(<SwapToolScreen />);

    await user.press(screen.getByText("Disable Changelly"));

    expect(Config.SWAP_DISABLED_PROVIDERS).toBe("cic,changelly");
  });
});
