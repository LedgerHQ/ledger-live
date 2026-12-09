import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { track } from "@shared/analytics";
import { PerpsSearchSection } from "./PerpsSearchSection";
import { createTestWrapper, PERPS_ENABLED_FLAGS } from "../../testing/createTestWrapper";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

const mockTrack = jest.mocked(track);

function renderSection(flags = PERPS_ENABLED_FLAGS) {
  const onOpenPerps = jest.fn();
  render(<PerpsSearchSection page="Portfolio" onOpenPerps={onOpenPerps} />, {
    wrapper: createTestWrapper(flags),
  });
  return { onOpenPerps, user: userEvent.setup() };
}

describe("PerpsSearchSection (Web)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render the BTC and ETH entries with their max leverage", () => {
    renderSection();

    expect(screen.getByText("perpsAssetEntryPoints.title")).toBeVisible();
    expect(screen.getByTestId("global-search-perps-item-bitcoin")).toHaveTextContent("BTC");
    expect(screen.getByTestId("global-search-perps-item-ethereum")).toHaveTextContent("ETH");
    expect(screen.queryByTestId("global-search-perps-item-solana")).not.toBeInTheDocument();
  });

  it("should render nothing when the entry points flag is off", () => {
    renderSection({ ...PERPS_ENABLED_FLAGS, entryPointsServices: { enabled: false } });

    expect(screen.queryByTestId("global-search-perps-section")).not.toBeInTheDocument();
  });

  it.each([
    ["global-search-perps-item-bitcoin", "bitcoin"],
    ["global-search-perps-item-ethereum", "ethereum"],
    ["global-search-perps-see-all", "all"],
  ])("should track %s as %s and open perps", async (testId, asset) => {
    const { onOpenPerps, user } = renderSection();

    await user.click(screen.getByTestId(testId));

    expect(onOpenPerps).toHaveBeenCalledTimes(1);
    expect(mockTrack).toHaveBeenCalledWith("button_clicked", {
      button: "perps global search",
      asset,
      page: "Portfolio",
    });
  });
});
