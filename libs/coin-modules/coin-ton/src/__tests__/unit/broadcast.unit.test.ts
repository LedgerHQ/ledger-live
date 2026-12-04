import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import { broadcastTx } from "../../bridge/bridgeHelpers/api";
import { makeBroadcast } from "../../broadcast";
import { buildOptimisticOperation } from "../../signOperation";
import { createMockTonContext, mockTonConfig } from "../../test/context";
import { DEFAULT_JETTON_TRANSFER_MAX_FEE } from "../../tuning";
import { account, transaction } from "../fixtures/common.fixtures";

jest.mock("../../bridge/bridgeHelpers/api");
const mockedHash = "validHash";
const broadcast = makeBroadcast(createMockTonContext());

describe("broadcast", () => {
  beforeAll(() => {
    const broadcastTxMock = jest.mocked(broadcastTx);
    broadcastTxMock.mockReturnValue(Promise.resolve(mockedHash));
  });

  it("should broadcast the coin transaction and add the hash in the optimistic transaction", async () => {
    const optimisticCoinOperation = buildOptimisticOperation(
      account,
      transaction,
      BigInt(DEFAULT_JETTON_TRANSFER_MAX_FEE),
    );

    const finalOperation = await broadcast({
      account,
      signedOperation: {
        operation: optimisticCoinOperation,
        signature: "0xS1gn4tUR3",
      },
    });

    expect(broadcastTx).toHaveBeenCalledWith(mockTonConfig, "0xS1gn4tUR3");
    expect(finalOperation).toEqual({
      ...optimisticCoinOperation,
      id: encodeOperationId(account.id, mockedHash, "OUT"),
      hash: mockedHash,
      subOperations: [],
      nftOperations: [],
    });
  });
});
