import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { tonDefaults } from "@ledgerhq/coin-ton/config";
import type { TonAccount, TonSubAccount, Transaction } from "@ledgerhq/coin-ton/types";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import BigNumber from "bignumber.js";
import { liveConfig } from "../../config/sharedConfig";
import { getDeviceTransactionConfig } from "../../transaction/deviceTransactionConfig";

const parentAccount = { type: "Account", currency: getCryptoCurrencyById("ton") } as TonAccount;
const tokenAccount = {
  type: "TokenAccount",
  token: { parentCurrencyId: "ton", units: [{ code: "NOT", magnitude: 9, name: "Notcoin" }] },
} as TonSubAccount;

const attachedTon = async () => {
  const fields = await getDeviceTransactionConfig({
    account: tokenAccount,
    parentAccount,
    transaction: {
      family: "ton",
      recipient: "recipient",
      amount: new BigNumber(1),
      comment: { isEncrypted: false, text: "" },
    } as Transaction,
    status: {
      errors: {},
      warnings: {},
      estimatedFees: new BigNumber(0),
      amount: new BigNumber(0),
      totalSpent: new BigNumber(0),
    },
  });
  return fields.find(field => field.label === "Amount");
};

describe("TON device transaction config", () => {
  beforeAll(() => LiveConfig.setConfig(liveConfig));
  afterEach(() => LiveConfig.setAllOverrides({}));

  it("should show the default TON attached to a jetton transfer", async () => {
    expect(await attachedTon()).toEqual({
      type: "text",
      label: "Amount",
      value: expect.stringMatching(/^0\.1\sGRAM$/),
    });
  });

  it("should show the TON the coin config attaches", async () => {
    LiveConfig.setOverride("config_currency_ton", {
      ...tonDefaults.ton,
      fees: { jettonTransferMaxFee: 50_000_000 },
    });

    expect(await attachedTon()).toEqual({
      type: "text",
      label: "Amount",
      value: expect.stringMatching(/^0\.05\sGRAM$/),
    });
  });
});
