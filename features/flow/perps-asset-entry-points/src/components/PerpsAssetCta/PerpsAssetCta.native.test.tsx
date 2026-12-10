import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { track } from "@shared/analytics";
import { PerpsAssetCta } from "./PerpsAssetCta";
import { createTestWrapper, PERPS_ENABLED_FLAGS } from "../../testing/createTestWrapper";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

const mockTrack = jest.mocked(track);

function renderCta(currencyId: string | undefined, flags = PERPS_ENABLED_FLAGS) {
  const onOpenPerps = jest.fn();
  render(<PerpsAssetCta currencyId={currencyId} page="Asset" onOpenPerps={onOpenPerps} />, {
    wrapper: createTestWrapper(flags),
  });
  return { onOpenPerps, user: userEvent.setup() };
}

describe("PerpsAssetCta (Native)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each(["bitcoin", "ethereum", "solana", "ripple", "zcash", "hyperevm"])(
    "should render the banner on the %s asset page",
    currencyId => {
      renderCta(currencyId);

      expect(screen.getByTestId("asset-detail-perps-cta")).toBeVisible();
      expect(screen.getByText("perpsAssetEntryPoints.banner.title")).toBeVisible();
    },
  );

  it("should render nothing on another asset", () => {
    renderCta("dogecoin");

    expect(screen.queryByTestId("asset-detail-perps-cta")).toBeNull();
  });

  it("should render nothing when the entry points flag is off", () => {
    renderCta("bitcoin", { ...PERPS_ENABLED_FLAGS, entryPointsServices: { enabled: false } });

    expect(screen.queryByTestId("asset-detail-perps-cta")).toBeNull();
  });

  it("should render nothing when the perps live app is off", () => {
    renderCta("bitcoin", {
      ...PERPS_ENABLED_FLAGS,
      ptxPerpsLiveApp: { enabled: false },
      ptxPerpsLiveAppMobile: { enabled: false },
    });

    expect(screen.queryByTestId("asset-detail-perps-cta")).toBeNull();
  });

  it("should keep the action button out of the accessibility tree and touch handling", () => {
    renderCta("bitcoin");

    const button = screen.getByTestId("asset-detail-perps-cta-button");
    expect(button).toHaveProp("accessible", false);
    expect(button).toHaveProp("pointerEvents", "none");
  });

  it("should track the press and open perps", async () => {
    const { onOpenPerps, user } = renderCta("bitcoin");

    await user.press(screen.getByText("perpsAssetEntryPoints.banner.title"));

    expect(onOpenPerps).toHaveBeenCalledTimes(1);
    expect(mockTrack).toHaveBeenCalledWith("button_clicked", {
      button: "perps",
      page: "Asset",
      asset: "bitcoin",
    });
  });
});
