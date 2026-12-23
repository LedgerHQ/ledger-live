import { applySolanaEarnRedirect, getEarnDepositParams } from "./earnRedirect";

const partner = { platform: "kiln-widget" as const, name: "Partner" };
const stakePrograms = {
  enabled: true,
  params: { list: ["solana"], redirects: { solana: partner } },
};

describe("applySolanaEarnRedirect", () => {
  it("should replace a partner redirect with the Earn deposit while staking is on", () => {
    const { params } = applySolanaEarnRedirect(stakePrograms, true);

    expect(params?.redirects.solana.platform).toBe("earn");
    expect(getEarnDepositParams(params?.redirects.solana)).toEqual({
      intent: "deposit",
      cryptoAssetId: "solana",
    });
  });

  it("should drop only an Earn redirect while staking is off", () => {
    const earn = {
      ...stakePrograms,
      params: { list: [], redirects: { solana: { platform: "earn" as const, name: "Earn" } } },
    };

    expect(applySolanaEarnRedirect(earn, false).params?.redirects).toEqual({});
    expect(applySolanaEarnRedirect(stakePrograms, false)).toBe(stakePrograms);
  });
});

describe("getEarnDepositParams", () => {
  it("should ignore a configured redirect", () => {
    expect(getEarnDepositParams(partner)).toBeNull();
    expect(getEarnDepositParams(null)).toBeNull();
  });
});
