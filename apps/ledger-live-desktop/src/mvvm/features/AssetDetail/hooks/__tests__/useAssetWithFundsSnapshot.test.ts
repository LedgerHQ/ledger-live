import { renderHook } from "tests/testSetup";
import { useAssetWithFundsSnapshot } from "../useAssetWithFundsSnapshot";

type Props = Parameters<typeof useAssetWithFundsSnapshot>[0];

const render = (initialProps: Props) =>
  renderHook((props: Props) => useAssetWithFundsSnapshot(props), { initialProps });

describe("useAssetWithFundsSnapshot", () => {
  it("returns undefined until the distribution is ready", () => {
    const { result } = render({ assetKey: "bitcoin", isReady: false, assetWithFunds: false });

    expect(result.current).toBeUndefined();
  });

  it("returns the value once the distribution is ready", () => {
    const { result } = render({ assetKey: "bitcoin", isReady: true, assetWithFunds: true });

    expect(result.current).toBe(true);
  });

  it("returns the value for an asset without a key", () => {
    const { result } = render({ assetKey: undefined, isReady: true, assetWithFunds: false });

    expect(result.current).toBe(false);
  });

  it("keeps the first value when the balance changes on the same asset", () => {
    const { result, rerender } = render({
      assetKey: "bitcoin",
      isReady: true,
      assetWithFunds: false,
    });

    rerender({ assetKey: "bitcoin", isReady: true, assetWithFunds: true });

    expect(result.current).toBe(false);
  });

  it("recomputes when navigating to another asset", () => {
    const { result, rerender } = render({
      assetKey: "bitcoin",
      isReady: true,
      assetWithFunds: false,
    });

    rerender({ assetKey: "ethereum", isReady: true, assetWithFunds: true });

    expect(result.current).toBe(true);
  });

  it("does not expose the previous asset value while the next asset is loading", () => {
    const { result, rerender } = render({
      assetKey: "bitcoin",
      isReady: true,
      assetWithFunds: true,
    });

    rerender({ assetKey: "ethereum", isReady: false, assetWithFunds: false });

    expect(result.current).toBeUndefined();
  });
});
