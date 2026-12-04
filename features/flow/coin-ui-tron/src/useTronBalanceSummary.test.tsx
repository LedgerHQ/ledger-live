import { waitFor } from "@testing-library/react";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import {
  makeTronTestStore,
  renderHookSettled,
  testAccountUUID,
  tronTestWrapper,
} from "./__tests__/tronTestStore";
import { useTronBalanceSummary } from "./useTronBalanceSummary";

const TRX = (value: number) => String(value * 1e6);

const renderSummary = (
  reads: Parameters<typeof makeTronTestStore>[0],
  options?: { discreet?: boolean },
) => {
  return renderHookSettled(() => useTronBalanceSummary({ accountUUID: testAccountUUID }, options), {
    wrapper: tronTestWrapper(makeTronTestStore(reads)),
  });
};

describe("useTronBalanceSummary", () => {
  it("shows the spendable balance as available and the locked part as frozen", async () => {
    const { result } = await renderSummary({
      balance: { balance: TRX(8), spendableBalance: TRX(5) },
    });

    await waitFor(() => expect(result.current?.available).toBe("5 TRX"));
    expect(result.current?.frozen).toBe("3 TRX");
  });

  it("shows a zero frozen amount when nothing is locked", async () => {
    const { result } = await renderSummary({
      balance: { balance: TRX(5), spendableBalance: TRX(5) },
    });

    await waitFor(() => expect(result.current?.frozen).toBe("0 TRX"));
  });

  it("shows the energy and the bandwidth of the account", async () => {
    const { result } = await renderSummary({ resources: { energy: "42", bandwidth: "500" } });

    await waitFor(() => expect(result.current).toMatchObject({ energy: "42", bandwidth: "500" }));
  });

  it("shows a dash for a resource the account has none of", async () => {
    const { result } = await renderSummary({ resources: { energy: "0", bandwidth: "0" } });

    await waitFor(() => expect(result.current).toMatchObject({ energy: "–", bandwidth: "–" }));
  });

  it("shows dashes while the balance and the resources are not read yet", async () => {
    const { result } = await renderSummary({});

    expect(result.current).toEqual({ available: "–", frozen: "–", bandwidth: "–", energy: "–" });
  });

  it("hides the amounts when discreet", async () => {
    const { result } = await renderSummary(
      { balance: { balance: TRX(8), spendableBalance: TRX(5) } },
      { discreet: true },
    );

    await waitFor(() => expect(result.current?.available).toBe("***"));
  });

  it("returns nothing on a token", async () => {
    const tokenId = CryptoOrTokenCurrencyIdSchema.parse(
      "tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t",
    );
    const { result } = await renderHookSettled(
      () => useTronBalanceSummary({ accountUUID: testAccountUUID, tokenId }),
      { wrapper: tronTestWrapper() },
    );

    expect(result.current).toBeNull();
  });
});
