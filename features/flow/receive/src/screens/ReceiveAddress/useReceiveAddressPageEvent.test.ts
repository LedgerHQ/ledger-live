import { renderHook } from "@testing-library/react";
import { trackPage } from "@shared/analytics";
import { createReceiveTracking } from "../../tracking";
import { useReceiveAddressPageEvent } from "./useReceiveAddressPageEvent";

jest.mock("@shared/analytics", () => ({ track: jest.fn(), trackPage: jest.fn() }));

type Params = Parameters<typeof useReceiveAddressPageEvent>[0];

const params: Params = {
  shown: undefined,
  verificationExits: 0,
  isVerified: false,
  isVerifyPopoverDisplayed: true,
  canVerifyOnDevice: true,
  isTokenAssociationRequired: false,
  tracking: createReceiveTracking({ asset: "ethereum", network: "ethereum", source: "Portfolio" }),
};

const renderPageEvent = (initialProps: Partial<Params>) =>
  renderHook((props: Partial<Params>) => useReceiveAddressPageEvent({ ...params, ...props }), {
    initialProps,
  });

describe("useReceiveAddressPageEvent", () => {
  beforeEach(() => jest.mocked(trackPage).mockClear());

  it("sends the page once the address is shown, with the screen's state and its entry point", () => {
    const { rerender } = renderPageEvent({});
    expect(trackPage).not.toHaveBeenCalled();

    rerender({ shown: "0x71C7" });
    rerender({ shown: "0x71C7", isVerifyPopoverDisplayed: false });

    expect(trackPage).toHaveBeenCalledTimes(1);
    expect(trackPage).toHaveBeenCalledWith({
      category: "Receive - Confirmation",
      props: {
        asset: "ethereum",
        network: "ethereum",
        isVerified: false,
        isVerifyPopoverDisplayed: true,
        canVerifyOnDevice: true,
        isTokenAssociationRequired: false,
        page: "Receive - Confirmation",
        flow: "receive",
        source: "Portfolio",
      },
    });
  });

  it("sends the page again for another address", () => {
    const { rerender } = renderPageEvent({ shown: "t1transparent" });

    rerender({ shown: "u1shielded" });

    expect(trackPage).toHaveBeenCalledTimes(2);
  });

  it("sends the page again, verified, when the screen comes back from the device verification", () => {
    const { rerender } = renderPageEvent({ shown: "0x71C7" });

    rerender({ shown: "0x71C7", verificationExits: 1, isVerified: true });

    expect(trackPage).toHaveBeenCalledTimes(2);
    expect(trackPage).toHaveBeenLastCalledWith({
      category: "Receive - Confirmation",
      props: expect.objectContaining({ isVerified: true }),
    });
  });

  it("sends the page without the network while the asset metadata is unknown", () => {
    renderPageEvent({
      shown: "0x71C7",
      tracking: createReceiveTracking({ asset: "ethereum/erc20/usd__coin" }),
    });

    expect(trackPage).toHaveBeenCalledWith({
      category: "Receive - Confirmation",
      props: expect.not.objectContaining({ network: expect.anything() }),
    });
  });
});
