import {
  getEarnDepositParams,
  withoutSolanaEarnRedirect,
  withSolanaEarnDeposit,
} from "./earnRedirect";

const partner = { platform: "kiln-widget" as const, name: "Partner" };
const stakePrograms = {
  enabled: true,
  params: { list: ["solana"], redirects: { solana: partner } },
};

describe("withSolanaEarnDeposit", () => {
  it("should replace a partner redirect with the Earn deposit", () => {
    const { params } = withSolanaEarnDeposit(stakePrograms);

    expect(params?.redirects.solana.platform).toBe("earn");
    expect(getEarnDepositParams(params?.redirects.solana)).toEqual({
      intent: "deposit",
      cryptoAssetId: "solana",
    });
  });
});

describe("withoutSolanaEarnRedirect", () => {
  it("should drop only an Earn redirect", () => {
    const earn = {
      ...stakePrograms,
      params: { list: [], redirects: { solana: { platform: "earn" as const, name: "Earn" } } },
    };

    expect(withoutSolanaEarnRedirect(earn).params?.redirects).toEqual({});
    expect(withoutSolanaEarnRedirect(stakePrograms)).toBe(stakePrograms);
  });
});

describe("getEarnDepositParams", () => {
  it("should ignore a configured redirect", () => {
    expect(getEarnDepositParams(partner)).toBeNull();
    expect(getEarnDepositParams(null)).toBeNull();
  });
});
