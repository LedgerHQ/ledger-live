import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import {
  getBorrowAssetEntry,
  getBorrowDeeplinkEntry,
  getBorrowWebviewInputs,
  parseBorrowEntry,
} from "./borrowEntry";

const WBTC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/wrapped_bitcoin");
const USDC = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin");
const STELLAR_USDC = CryptoOrTokenCurrencyIdSchema.parse(
  "stellar/asset/USDC:GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
);

describe("getBorrowDeeplinkEntry", () => {
  it.each([undefined, {}, { action: "open" }])(
    "returns a deeplink entry without deposit params for the query %p",
    query => {
      expect(getBorrowDeeplinkEntry(query)).toEqual({ source: "deeplink" });
    },
  );

  it("ignores currency ids when the intent is not deposit", () => {
    expect(getBorrowDeeplinkEntry({ intent: "dashboard", collateralCurrencyId: WBTC })).toEqual({
      source: "deeplink",
    });
  });

  it("keeps the deposit params of the link", () => {
    expect(getBorrowDeeplinkEntry({ intent: "deposit", collateralCurrencyId: WBTC })).toEqual({
      source: "deeplink",
      intent: "deposit",
      collateralCurrencyId: WBTC,
    });
  });

  it("accepts currency ids with parentheses", () => {
    const loanCurrencyId = "polygon/erc20/(pos)_dai_stablecoin";
    expect(getBorrowDeeplinkEntry({ intent: "deposit", loanCurrencyId })).toEqual({
      source: "deeplink",
      intent: "deposit",
      loanCurrencyId,
    });
  });

  it("accepts currency ids with colons", () => {
    expect(
      getBorrowDeeplinkEntry({ intent: "deposit", collateralCurrencyId: "sui/coin/0x2::a::B" }),
    ).toEqual({
      source: "deeplink",
      intent: "deposit",
      collateralCurrencyId: "sui/coin/0x2::a::B",
    });
  });

  it("drops an empty currency id", () => {
    expect(getBorrowDeeplinkEntry({ intent: "deposit", loanCurrencyId: "" })).toEqual({
      source: "deeplink",
      intent: "deposit",
    });
  });

  it("drops params outside the deposit whitelist and invalid currency ids", () => {
    expect(
      getBorrowDeeplinkEntry({
        intent: "deposit",
        collateralCurrencyId: "<script>",
        goToURL: "https://evil.example",
        returnTo: "/settings",
        action: "go-back",
      }),
    ).toEqual({ source: "deeplink", intent: "deposit" });
  });

  it("drops a currency id longer than 200 characters", () => {
    expect(getBorrowDeeplinkEntry({ intent: "deposit", loanCurrencyId: "a".repeat(201) })).toEqual({
      source: "deeplink",
      intent: "deposit",
    });
  });

  it("sets the deeplink source even when the link claims another source", () => {
    expect(getBorrowDeeplinkEntry({ intent: "deposit", source: "asset_page" }).source).toBe(
      "deeplink",
    );
  });
});

describe("getBorrowAssetEntry", () => {
  it("maps a collateral target to collateralCurrencyId", () => {
    expect(getBorrowAssetEntry({ role: "collateral", currencyId: WBTC })).toEqual({
      source: "asset_page",
      intent: "deposit",
      collateralCurrencyId: WBTC,
    });
  });

  it("maps a loan target to loanCurrencyId", () => {
    expect(getBorrowAssetEntry({ role: "loan", currencyId: USDC })).toEqual({
      source: "asset_page",
      intent: "deposit",
      loanCurrencyId: USDC,
    });
  });
});

describe("parseBorrowEntry", () => {
  it.each([undefined, null, {}, { returnTo: "/" }, { source: "partner", intent: "deposit" }])(
    "returns undefined when the state %p carries no entry",
    state => {
      expect(parseBorrowEntry(state)).toBeUndefined();
    },
  );

  it("reads back a deposit entry and drops unrelated state", () => {
    expect(
      parseBorrowEntry({
        source: "asset_page",
        intent: "deposit",
        loanCurrencyId: USDC,
        returnTo: "/asset/usdc",
      }),
    ).toEqual({ source: "asset_page", intent: "deposit", loanCurrencyId: USDC });
  });

  it("reads back an asset page entry whose currency id has colons", () => {
    expect(
      parseBorrowEntry(getBorrowAssetEntry({ role: "loan", currencyId: STELLAR_USDC })),
    ).toEqual({ source: "asset_page", intent: "deposit", loanCurrencyId: STELLAR_USDC });
  });

  it("reads back an entry without deposit intent", () => {
    expect(parseBorrowEntry({ source: "deeplink", returnTo: "/" })).toEqual({
      source: "deeplink",
    });
  });
});

describe("getBorrowWebviewInputs", () => {
  const hostInputs = { theme: "dark", lang: "en" };

  it("returns the host inputs when there is no entry", () => {
    expect(getBorrowWebviewInputs(undefined, hostInputs)).toEqual(hostInputs);
  });

  it("returns the host inputs for an entry without deposit intent", () => {
    expect(getBorrowWebviewInputs({ source: "deeplink" }, hostInputs)).toEqual(hostInputs);
  });

  it("adds the deposit entry params to the host inputs", () => {
    expect(
      getBorrowWebviewInputs(
        { source: "asset_page", intent: "deposit", collateralCurrencyId: WBTC },
        hostInputs,
      ),
    ).toEqual({
      source: "asset_page",
      intent: "deposit",
      collateralCurrencyId: WBTC,
      theme: "dark",
      lang: "en",
    });
  });

  it("lets the host inputs win over entry params of the same name", () => {
    const entry = { source: "deeplink", intent: "deposit", theme: "light" } as const;
    expect(getBorrowWebviewInputs(entry, hostInputs).theme).toBe("dark");
  });
});
