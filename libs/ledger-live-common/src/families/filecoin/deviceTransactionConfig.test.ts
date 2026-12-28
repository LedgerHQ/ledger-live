/* eslint-disable @typescript-eslint/consistent-type-assertions */
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { Methods } from "@ledgerhq/coin-filecoin/bridge/utils";
import legacyDeviceTransactionConfig from "@ledgerhq/coin-filecoin/deviceTransactionConfig";
import type {
  Transaction as LegacyTransaction,
  TransactionStatus,
} from "@ledgerhq/coin-filecoin/types/index";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type { GenericTransaction } from "../../bridge/generic-coin-framework/types";
import getDeviceTransactionConfig from "./deviceTransactionConfig";

const F1_RECIPIENT = "f1plmg3kklvmnodfboimcq5w27mnfs2hwjtas6gia";
const ETH_RECIPIENT = "0x689c9b3232210aa9b84ef444d0ef35d11102ad1f";

const currency = getCryptoCurrencyById("filecoin");
const parentAccount = { type: "Account", currency } as Account;
const tokenAccount = {
  type: "TokenAccount",
  token: { units: [{ name: "USDFC", code: "USDFC", magnitude: 18 }] },
} as unknown as AccountLike;
const status = { estimatedFees: new BigNumber(0) } as TransactionStatus;

const generic = (recipient: string): GenericTransaction => ({
  family: "filecoin",
  mode: "send",
  amount: new BigNumber(1),
  recipient,
  useAllAmount: false,
  fees: new BigNumber(20402),
  feeParameters: { gasFeeCap: "101", filecoinGasLimit: "202", gasPremium: "3" },
});

const legacy = (recipient: string, method: number): LegacyTransaction => ({
  family: "filecoin",
  amount: new BigNumber(1),
  recipient,
  useAllAmount: false,
  method,
  version: 0,
  nonce: 0,
  gasFeeCap: new BigNumber(101),
  gasLimit: new BigNumber(202),
  gasPremium: new BigNumber(3),
});

describe("filecoin getDeviceTransactionConfig", () => {
  it.each([
    ["an f1 recipient as a Transfer", F1_RECIPIENT, Methods.Transfer],
    ["a 0x recipient as an InvokeEVM", ETH_RECIPIENT, Methods.InvokeEVM],
  ])(
    "shows the estimated gas of a generic send to %s, as the legacy bridge would",
    async (_, recipient, method) => {
      const fields = await getDeviceTransactionConfig({
        account: parentAccount,
        parentAccount,
        transaction: generic(recipient),
        status,
      });

      expect(fields).toEqual(
        await legacyDeviceTransactionConfig({
          account: parentAccount,
          parentAccount,
          transaction: legacy(recipient, method),
          status,
        }),
      );
      expect(fields).toContainEqual(expect.objectContaining({ type: "filecoin.gasLimit" }));
    },
  );

  it("shows the gas limit and the ERC-20 method of a generic token send", async () => {
    const fields = await getDeviceTransactionConfig({
      account: tokenAccount,
      parentAccount,
      transaction: generic(ETH_RECIPIENT),
      status,
    });

    expect(fields).toEqual(
      await legacyDeviceTransactionConfig({
        account: tokenAccount,
        parentAccount,
        transaction: legacy(ETH_RECIPIENT, Methods.InvokeEVM),
        status,
      }),
    );
    expect(fields).toContainEqual({
      type: "filecoin.method",
      label: "Method",
      value: "ERC20 Transfer",
    });
  });

  it("hands a legacy transaction to the legacy configuration unchanged", async () => {
    const transaction = legacy(F1_RECIPIENT, Methods.Transfer);

    expect(
      await getDeviceTransactionConfig({
        account: parentAccount,
        parentAccount,
        transaction,
        status,
      }),
    ).toEqual(
      await legacyDeviceTransactionConfig({
        account: parentAccount,
        parentAccount,
        transaction,
        status,
      }),
    );
  });
});
