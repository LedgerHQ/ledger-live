import { waitFor } from "@testing-library/react";
import {
  makeTronHost,
  makeTronTestStore,
  renderHookSettled,
  testAccountUUID,
  tronTestWrapper,
} from "./__tests__/tronTestStore";
import { createTronCoinUI } from "./createTronCoinUI";

describe("createTronCoinUI", () => {
  it("fills the Tron slots of the surfaces it implements", async () => {
    const tronUI = createTronCoinUI(makeTronHost().host);

    expect(tronUI.accountDetail?.BalanceSummary).toBeDefined();
    expect(tronUI.accountDetail?.Delegations).toBeDefined();
    expect(tronUI.accountActions?.useAccountActions).toBeDefined();
    expect(tronUI.receive?.addressConfig).toBeDefined();
  });

  it("serves the view models to the legacy views with the host it was created with", async () => {
    const { host, coinUIHost } = makeTronHost();
    const tronUI = createTronCoinUI(host);

    const { result } = await renderHookSettled(
      () => ({
        summary: tronUI.useTronBalanceSummary({ accountUUID: testAccountUUID }),
        votes: tronUI.useTronVotes({ accountUUID: testAccountUUID }),
      }),
      {
        wrapper: tronTestWrapper(makeTronTestStore({ resources: { energy: "42" } }), coinUIHost),
      },
    );

    await waitFor(() => expect(result.current.votes).not.toBeNull());
    expect(result.current.summary?.energy).toBe("42");
  });
});
