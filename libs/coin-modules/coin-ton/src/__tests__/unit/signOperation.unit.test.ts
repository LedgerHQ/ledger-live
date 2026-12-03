import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import { Address, Cell, beginCell, storeMessage } from "@ton/core";
import BigNumber from "bignumber.js";
import { lastValueFrom, toArray } from "rxjs";
import { fetchAccountInfo } from "../../bridge/bridgeHelpers/api";
import type { TonCoinConfig } from "../../config";
import { buildSignOperation } from "../../signOperation";
import { TonSigner } from "../../signer";
import { createMockTonContext, mockTonConfig } from "../../test/context";
import type { Transaction } from "../../types";
import {
  account,
  accountInfo,
  jettonTransaction,
  totalFees,
  transaction,
} from "../fixtures/common.fixtures";

jest.mock("../../bridge/bridgeHelpers/api");

const spySignTransaction = jest.fn().mockImplementation(async () =>
  Promise.resolve(
    beginCell()
      .store(
        storeMessage({
          info: {
            type: "external-in",
            dest: Address.parse("EQDzd8aeBOU-jqYw_ZSuZjceI5p-F4b7HMprAsUJAtRPbJfg"),
            importFee: BigInt(0),
          },
          body: new Cell(),
        }),
      )
      .endCell(),
  ),
);

const mockSignerContext: SignerContext<TonSigner> = <T>(
  _: string,
  fn: (signer: TonSigner) => Promise<T>,
) => {
  return fn({
    signTransaction: spySignTransaction,
    getAddress: jest.fn(),
    validateAddress: jest.fn(),
  });
};

const signWith = (fees: TonCoinConfig["fees"], tx: Transaction) =>
  lastValueFrom(
    buildSignOperation(
      mockSignerContext,
      createMockTonContext({ ...mockTonConfig, fees }),
    )({ account, transaction: { ...tx, fees: totalFees }, deviceId: "" }).pipe(toArray()),
  );

describe("signOperation", () => {
  beforeAll(() => {
    const fetchAccountInfoMock = jest.mocked(fetchAccountInfo);
    fetchAccountInfoMock.mockReturnValue(Promise.resolve(accountInfo));
  });

  it("should return an optimistic operation and a signed hash returned by the app bindings", done => {
    const signOperation = buildSignOperation(mockSignerContext, createMockTonContext());

    const signOpObservable = signOperation({
      account,
      transaction: { ...transaction, fees: totalFees },
      deviceId: "",
    });

    signOpObservable.subscribe(obs => {
      if (obs.type === "signed") {
        const {
          signedOperation: { signature, operation },
        } = obs;

        const { amount } = transaction;

        expect(operation).toEqual({
          id: "",
          hash: "",
          type: "OUT",
          value: new BigNumber(amount).plus(totalFees),
          fee: totalFees,
          blockHash: null,
          blockHeight: null,
          senders: [account.freshAddress],
          recipients: [transaction.recipient],
          accountId: account.id,
          date: expect.any(Date),
          extra: {
            comment: {
              isEncrypted: false,
              text: "",
            },
            explorerHash: "",
            lt: "",
          },
        });
        expect(signature).toBe(
          "te6cckEBAQEASAAAi4gB5u+NPAnKfR1MYfspXMxuPEc0/C8N9jmU1gWKEgWontgEQA83fGngTlPo6mMP2UrmY3HiOafheG+xzKawLFCQLUT2wCDSMh+F",
        );
        done();
      }
    });
  });

  it("signs a TON transfer whatever the jetton attachment config", async () => {
    const events = await signWith({ jettonTransferMaxFee: -1 }, transaction);

    expect(events.at(-1)?.type).toBe("signed");
  });

  it("records the signed jetton attachment in the optimistic operation", async () => {
    const events = await signWith({ jettonTransferMaxFee: 50_000_000 }, jettonTransaction);

    const signed = events.at(-1);
    const operation = signed?.type === "signed" ? signed.signedOperation.operation : undefined;
    const attachment = new BigNumber(50_000_000);
    expect(operation?.value).toEqual(attachment);
    expect(operation?.fee).toEqual(attachment);
    expect(operation?.subOperations?.[0]?.fee).toEqual(attachment);
  });

  it("refuses a jetton transfer whose attachment exceeds the parent balance before the device prompt", async () => {
    spySignTransaction.mockClear();

    await expect(
      signWith({ jettonTransferMaxFee: Number(accountInfo.balance) + 1 }, jettonTransaction),
    ).rejects.toMatchObject({ name: "TonNotEnoughBalanceInParentAccount", amount: "7.726736263" });
    expect(spySignTransaction).not.toHaveBeenCalled();
  });
});
