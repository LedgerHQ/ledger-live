import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import {
  createBorrowEntryOpenId,
  createBorrowOpenId,
  resolveBorrowSession,
  type BorrowSession,
} from "./borrowSession";

const WBTC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/wrapped_bitcoin");
const USDC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin");

const depositSession: BorrowSession = {
  openId: "1",
  entry: { source: "deeplink", intent: "deposit", collateralCurrencyId: WBTC },
};

describe("createBorrowOpenId", () => {
  it("returns a different id on each call", () => {
    expect(createBorrowOpenId()).not.toBe(createBorrowOpenId());
  });
});

describe("createBorrowEntryOpenId", () => {
  it("returns no id for an entry without deposit intent", () => {
    expect(createBorrowEntryOpenId({ source: "deeplink" })).toBeUndefined();
  });

  it("returns a new id for each deposit entry", () => {
    const entry = { source: "deeplink", intent: "deposit" } as const;
    const first = createBorrowEntryOpenId(entry);

    expect(first).toEqual(expect.any(String));
    expect(createBorrowEntryOpenId(entry)).not.toBe(first);
  });
});

describe("resolveBorrowSession", () => {
  it("starts a session without openId for a plain link", () => {
    expect(resolveBorrowSession(undefined, { source: "deeplink" })).toEqual({
      openId: undefined,
      entry: { source: "deeplink" },
    });
  });

  it("keeps the current session for a plain link", () => {
    expect(resolveBorrowSession(depositSession, { source: "deeplink" })).toBe(depositSession);
  });

  it("keeps the current session for the same openId", () => {
    expect(resolveBorrowSession(depositSession, { ...depositSession.entry, openId: "1" })).toBe(
      depositSession,
    );
  });

  it.each([null, undefined, { foo: 1 }])(
    "keeps the current session when the state %p carries no openId",
    state => {
      expect(resolveBorrowSession(depositSession, state)).toBe(depositSession);
    },
  );

  it("starts a new session with the entry of a new openId", () => {
    expect(
      resolveBorrowSession(depositSession, {
        source: "deeplink",
        intent: "deposit",
        loanCurrencyId: USDC,
        openId: "2",
      }),
    ).toEqual({
      openId: "2",
      entry: { source: "deeplink", intent: "deposit", loanCurrencyId: USDC },
    });
  });

  it("starts a session without entry for a new openId alone", () => {
    expect(resolveBorrowSession(depositSession, { openId: "2" })).toEqual({
      openId: "2",
      entry: undefined,
    });
  });
});
