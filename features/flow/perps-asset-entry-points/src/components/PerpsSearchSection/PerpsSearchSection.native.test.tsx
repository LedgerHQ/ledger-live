import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { track } from "@shared/analytics";
import { PerpsSearchSection } from "./PerpsSearchSection";
import { createTestWrapper, PERPS_ENABLED_FLAGS } from "../../testing/createTestWrapper";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));
jest.mock("@ledgerhq/crypto-icons/native", () => () => null);

const mockTrack = jest.mocked(track);

function renderSection(flags = PERPS_ENABLED_FLAGS) {
  const onOpenPerps = jest.fn();
  render(<PerpsSearchSection page="Portfolio" onOpenPerps={onOpenPerps} />, {
    wrapper: createTestWrapper(flags),
  });
  return { onOpenPerps, user: userEvent.setup() };
}

describe("PerpsSearchSection (Native)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render the BTC and ETH entries", () => {
    renderSection();

    expect(screen.getByText("perpsAssetEntryPoints.title")).toBeVisible();
    expect(screen.getByTestId("global-search-perps-item-bitcoin")).toBeVisible();
    expect(screen.getByTestId("global-search-perps-item-ethereum")).toBeVisible();
    expect(screen.queryByTestId("global-search-perps-item-solana")).toBeNull();
  });

  it("should render nothing when the perps live app is off", () => {
    renderSection({
      ...PERPS_ENABLED_FLAGS,
      ptxPerpsLiveApp: { enabled: false },
      ptxPerpsLiveAppMobile: { enabled: false },
    });

    expect(screen.queryByTestId("global-search-perps-section")).toBeNull();
  });

  it.each([
    ["global-search-perps-item-bitcoin", "bitcoin"],
    ["global-search-perps-item-ethereum", "ethereum"],
    ["global-search-perps-see-all", "all"],
  ])("should track %s as %s and open perps", async (testId, asset) => {
    const { onOpenPerps, user } = renderSection();

    await user.press(screen.getByTestId(testId));

    expect(onOpenPerps).toHaveBeenCalledTimes(1);
    expect(mockTrack).toHaveBeenCalledWith("button_clicked", {
      button: "perps global search",
      asset,
      page: "Portfolio",
    });
  });
});
