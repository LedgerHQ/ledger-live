import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { isZcashShieldedEnabled, setZcashShieldedEnabled } from "../../zcashRouting";
import { sendFeatures } from "./features";

const celo = getCryptoCurrencyById("celo");
const stellar = getCryptoCurrencyById("stellar");
const ethereum = getCryptoCurrencyById("ethereum");
const zcash = getCryptoCurrencyById("zcash");
const tron = getCryptoCurrencyById("tron");

describe("sendFeatures.hasDefaultStrategy / getDefaultStrategyPatch", () => {
  it("Celo: declares a default strategy that clears feesStrategy + fees only", () => {
    expect(sendFeatures.hasDefaultStrategy(celo)).toBe(true);

    const patch = sendFeatures.getDefaultStrategyPatch(celo);
    expect(patch).toEqual({ feesStrategy: undefined, fees: undefined });
    expect(patch).not.toHaveProperty("feeCurrency");
    expect(patch).not.toHaveProperty("feeCurrencyUnwrapped");
    expect(patch).not.toHaveProperty("feeCurrencyAccountId");
  });

  it("Stellar: declares a default strategy that clears feesStrategy + fees + customFees", () => {
    expect(sendFeatures.hasDefaultStrategy(stellar)).toBe(true);

    const patch = sendFeatures.getDefaultStrategyPatch(stellar);
    expect(patch).toEqual({
      feesStrategy: undefined,
      fees: undefined,
      customFees: undefined,
    });
  });

  it("EVM: has no default strategy (preset-based fees)", () => {
    expect(sendFeatures.hasDefaultStrategy(ethereum)).toBe(false);
    expect(sendFeatures.getDefaultStrategyPatch(ethereum)).toBeNull();
  });

  it("returns false/null for an undefined currency", () => {
    expect(sendFeatures.hasDefaultStrategy(undefined)).toBe(false);
    expect(sendFeatures.getDefaultStrategyPatch(undefined)).toBeNull();
  });
});

describe("sendFeatures.getTrackingAttributes", () => {
  // The registry hands Zcash its full descriptor only when this flag is on; otherwise it
  // hands the transparent-only one (bridge/descriptor/registry.ts).
  const previousShieldedEnabled = isZcashShieldedEnabled();

  beforeEach(() => {
    setZcashShieldedEnabled(true);
  });

  afterEach(() => {
    // Module-level global state shared across every suite in this jest worker.
    setZcashShieldedEnabled(previousShieldedEnabled);
  });

  it("Zcash: forwards the descriptor's privacy/transferFlow attributes once the recipient is classified", () => {
    const transaction = {
      family: "zcash",
      sender: "private",
      recipientType: "public",
      transferType: "shielded-to-transparent",
    };

    expect(sendFeatures.getTrackingAttributes(zcash, transaction)).toEqual({
      privacy: "private",
      transferFlow: "private-to-public",
    });
  });

  it("Zcash: forwards only privacy between the source pool pick and the recipient", () => {
    const transaction = { family: "zcash", sender: "private", transferType: "shielded" };

    expect(sendFeatures.getTrackingAttributes(zcash, transaction)).toEqual({
      privacy: "private",
    });
  });

  it("Zcash: returns {} before a source pool is picked", () => {
    const transaction = { family: "zcash", transferType: "transparent" };

    expect(sendFeatures.getTrackingAttributes(zcash, transaction)).toEqual({});
  });

  it("EVM: returns {} (no tracking-attributes hook declared)", () => {
    expect(sendFeatures.getTrackingAttributes(ethereum, {})).toEqual({});
  });

  it("returns {} for an undefined currency", () => {
    expect(sendFeatures.getTrackingAttributes(undefined, {})).toEqual({});
  });
});

describe("sendFeatures.getFeeResources", () => {
  const resources = { energyFromAccount: "10", bandwidthFromAccount: "20" };
  const transaction = { feeParameters: { energyEstimated: true, ...resources } };

  it("asks the family's descriptor", () => {
    expect(sendFeatures.getFeeResources(tron, transaction)).toEqual(resources);
  });

  it.each([ethereum, undefined])("is unknown without a hook", currency => {
    expect(sendFeatures.getFeeResources(currency, transaction)).toBeNull();
  });
});

describe("sendFeatures.rentChangesFee", () => {
  it("asks the parent family's descriptor for a token", () => {
    const trc20 = { type: "TokenCurrency", tokenType: "trc20", parentCurrencyId: "tron" };

    expect(sendFeatures.rentChangesFee(trc20 as TokenCurrency)).toBe(true);
    expect(sendFeatures.rentChangesFee(tron)).toBe(false);
  });

  it("returns false when the family declares no hook", () => {
    expect(sendFeatures.rentChangesFee(ethereum)).toBe(false);
  });

  it("returns false for an undefined currency", () => {
    expect(sendFeatures.rentChangesFee(undefined)).toBe(false);
  });
});

describe("sendFeatures.roundAmount", () => {
  const amount = new BigNumber("12345678901234567890").shiftedBy(20);
  const xrpIou = { type: "TokenCurrency", tokenType: "iou", parentCurrencyId: "ripple" };
  const xrpMpt = { type: "TokenCurrency", tokenType: "mpt", parentCurrencyId: "ripple" };

  it("rounds an XRP IOU amount down to 16 significant digits", () => {
    const rounded = sendFeatures.roundAmount(xrpIou as TokenCurrency, amount);

    expect(rounded.toFixed()).toBe(new BigNumber("1234567890123456").shiftedBy(24).toFixed());
  });

  it("keeps an XRP MPT or native amount", () => {
    expect(sendFeatures.roundAmount(xrpMpt as TokenCurrency, amount)).toBe(amount);
    expect(sendFeatures.roundAmount(getCryptoCurrencyById("ripple"), amount)).toBe(amount);
  });

  it("keeps the amount of a family that declares no rounding", () => {
    expect(sendFeatures.roundAmount(ethereum, amount)).toBe(amount);
    expect(sendFeatures.roundAmount(undefined, amount)).toBe(amount);
  });
});

describe("sendFeatures.canSendMax", () => {
  it("offers Max on an XRP token, not on XRP itself", () => {
    const xrpIou = { type: "TokenCurrency", tokenType: "iou", parentCurrencyId: "ripple" };
    const xrpMpt = { type: "TokenCurrency", tokenType: "mpt", parentCurrencyId: "ripple" };

    expect(sendFeatures.canSendMax(xrpIou as TokenCurrency)).toBe(true);
    expect(sendFeatures.canSendMax(xrpMpt as TokenCurrency)).toBe(true);
    expect(sendFeatures.canSendMax(getCryptoCurrencyById("ripple"))).toBe(false);
  });

  it("offers Max on a coin and its token when the family declares nothing", () => {
    const erc20 = { type: "TokenCurrency", tokenType: "erc20", parentCurrencyId: "ethereum" };

    expect(sendFeatures.canSendMax(erc20 as TokenCurrency)).toBe(true);
    expect(sendFeatures.canSendMax(ethereum)).toBe(true);
  });
});

describe("sendFeatures.getRecipientAccountPatchBuilder", () => {
  const previousShieldedEnabled = isZcashShieldedEnabled();
  const params = (recipient: string) => ({
    account: { type: "Account", id: "a", currency: { family: "zcash" } } as never,
    recipient,
    accounts: [],
    transaction: { family: "zcash" },
  });

  beforeEach(() => {
    setZcashShieldedEnabled(true);
  });

  afterEach(() => {
    setZcashShieldedEnabled(previousShieldedEnabled);
  });

  it("returns an empty patch for a family that declares no recipient account", () => {
    expect(sendFeatures.getRecipientAccountPatchBuilder(ethereum)(params("0xabc"))).toEqual({});
  });

  it("returns an empty patch for an undefined currency", () => {
    expect(sendFeatures.getRecipientAccountPatchBuilder(undefined)(params("0xabc"))).toEqual({});
  });

  it("returns Zcash's builder, which clears the declaration for a non-sibling recipient", () => {
    expect(sendFeatures.getRecipientAccountPatchBuilder(zcash)(params("u1unknown"))).toEqual({
      recipientAccountIndex: undefined,
    });
  });
});
