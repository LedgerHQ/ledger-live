import { renderHook } from "tests/testSetup";
import { tronHost } from "./tronHost";

jest.mock("@ledgerhq/live-common/families/tron/react", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/tron/react"),
  useTronSuperRepresentatives: () => [{ address: "sr-1" }, { address: "sr-2" }],
}));

describe("tronHost", () => {
  it("ranks the Super Representatives by their position in the network list", () => {
    const { result } = renderHook(() => tronHost.useSuperRepresentatives());

    expect(result.current).toEqual([
      { address: "sr-1", rank: 0 },
      { address: "sr-2", rank: 1 },
    ]);
  });
});
