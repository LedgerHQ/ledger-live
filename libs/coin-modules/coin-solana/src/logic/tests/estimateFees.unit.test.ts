import { TEST_LOGGER } from "../../test/logger";
import type {
  StakingTransactionIntent,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import { SYSTEM_PROGRAM_ADDRESS } from "@solana-program/system";
import { AccountRole, address } from "@solana/kit";
import type { ChainAPI } from "../../network";
import {
  compileUnsignedTransaction,
  getFirstInstruction,
  getRecentBlockhash,
  serializeTransaction,
} from "../../network/chain/transaction";
import { estimateFees, estimateTxFee, unstakeReserve } from "../estimateFees";
import { TEST_CONFIG } from "../../test/coinConfig";

jest.mock("../craftTransaction", () => {
  const actual = jest.requireActual("../craftTransaction");
  return {
    ...actual,
    buildVersionedTransaction: jest.fn(),
    resolveRecipientDescriptor: jest.fn(actual.resolveRecipientDescriptor),
  };
});

jest.mock("../../network/chain/web3", () => ({
  ...jest.requireActual("../../network/chain/web3"),
  getStakeAccountAddressWithSeed: jest.fn().mockResolvedValue("stakeAccAddress"),
}));

const { buildVersionedTransaction, resolveRecipientDescriptor } =
  jest.requireMock("../craftTransaction");

const TEST_ADDRESS = "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM";
const TEST_RECIPIENT = "AjmMiagw33Ad4WdPR3y2QWsDXaLxmsiSZEpMfpT1Q9uZ";

function mintAccountInfo(program: string, extensions?: unknown[]) {
  return {
    data: {
      parsed: {
        type: "mint",
        info: {
          decimals: 6,
          freezeAuthority: null,
          isInitialized: true,
          mintAuthority: null,
          supply: "1000000000000",
          ...(extensions ? { extensions } : {}),
        },
      },
      program,
      space: 82,
    },
    executable: false,
    lamports: 1461600,
    owner: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
    rentEpoch: 0,
  };
}

const PARTNER_RAW_TX =
  "AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEDNzWs4isgmR+LEHY8ZcgBBLMnC4ckD1iuhSa2/Y+69I91oyGFaAZ/9w4srgx9KoqiHtPM6Vur7h4D6XVoSgrEhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALt5JNk+MAN8BXYrlkxMEL1C/sM3+ZFYwZw4eofBOKp4BAgIAAQwCAAAAgJaYAAAAAAA=";

const NEW_BLOCKHASH = "EEbZs6DmDyDjucyYbo3LwVJU7pQYuVopYcYTSEZXskW3";

function createMockApi(feeResponses: (number | null)[] = [5000]): ChainAPI {
  let callIdx = 0;
  return {
    getFeeForMessage: jest.fn().mockImplementation(() => {
      const val =
        callIdx < feeResponses.length
          ? feeResponses[callIdx]
          : feeResponses[feeResponses.length - 1];
      callIdx++;
      return Promise.resolve(val);
    }),
    getLatestBlockhash: jest.fn().mockResolvedValue({
      blockhash: NEW_BLOCKHASH,
      lastValidBlockHeight: 100,
    }),
    getAccountInfo: jest.fn().mockResolvedValue(null),
    getEpochInfo: jest.fn().mockResolvedValue({ epoch: 0 }),
    getMinimumBalanceForRentExemption: jest.fn().mockResolvedValue(0),
  } as unknown as ChainAPI;
}

const OLD_BLOCKHASH = "8RgQBB8zzKkv4iuHMo5F9Ku3rRDGjXbQxd1FgiFzqQ97";
const FRESH_BLOCKHASH = "BNrsuybC7PXC2KLaUB9XK9LLqcP3odbiUX13PmumJMas";

function onChainTx(blockhash: string, label = "") {
  return compileUnsignedTransaction({
    payer: TEST_ADDRESS,
    blockhash,
    instructions: [{ programAddress: SYSTEM_PROGRAM_ADDRESS, data: Buffer.from(label) }],
  });
}

function transactionOf(message: Uint8Array) {
  return { messageBytes: message, signatures: {} } as unknown as ReturnType<typeof onChainTx>;
}

function blockhashOf(message: Uint8Array): string {
  return getRecentBlockhash(transactionOf(message));
}

function labelOf(message: Uint8Array): string {
  return Buffer.from(getFirstInstruction(transactionOf(message))?.data ?? []).toString();
}

function setupBuildMock(blockhash = OLD_BLOCKHASH) {
  buildVersionedTransaction.mockResolvedValue([onChainTx(blockhash), {}, jest.fn()]);
}

describe("estimateFees", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return estimated fee wrapped as BigInt", async () => {
    const api = createMockApi([5000]);
    setupBuildMock();

    const result = await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "native" },
    });

    expect(result).toEqual({ value: 5000n });
  });

  it.each([
    ["prices the memo, whose compute units the priority fee charges", "invoice-42", "invoice-42"],
    ["leaves out an oversized memo, which validateIntent reports", "x".repeat(501), undefined],
  ])("%s", async (_name, value, priced) => {
    const api = createMockApi([5000]);
    setupBuildMock();

    await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "native" },
      memo: { type: "string", kind: "text", value },
    });

    const tx = buildVersionedTransaction.mock.calls[0][2];
    expect(tx.model.commandDescriptor.command.memo).toBe(priced);
  });

  it("prices the memo of a token transfer too", async () => {
    const api = createMockApi([5000]);
    setupBuildMock();

    await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "spl-token", assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
      memo: { type: "string", kind: "text", value: "invoice-42" },
    } as TransactionIntent);

    const tx = buildVersionedTransaction.mock.calls[0][2];
    expect(tx.model.kind).toBe("token.transfer");
    expect(tx.model.commandDescriptor.command.memo).toBe("invoice-42");
  });

  it("should map token intent to token.transfer kind", async () => {
    const api = createMockApi([5000]);
    setupBuildMock();

    await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "spl-token", assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
    } as TransactionIntent);

    const tx = buildVersionedTransaction.mock.calls[0][2];
    expect(tx.model.kind).toBe("token.transfer");
  });

  it("should use spl-token program for standard SPL token intents", async () => {
    const api = createMockApi([5000]);
    (api.getAccountInfo as jest.Mock).mockResolvedValue(mintAccountInfo("spl-token"));
    setupBuildMock();

    await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "spl-token", assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
    } as TransactionIntent);

    const tx = buildVersionedTransaction.mock.calls[0][2];
    const command = tx.model.commandDescriptor.command;
    expect(command.tokenProgram).toBe("spl-token");
    expect(command.extensions).toBeUndefined();
  });

  it("measures a Token-2022 mint with the Token-2022 dummy, whatever the asset type says", async () => {
    const api = createMockApi([5000]);
    (api.getAccountInfo as jest.Mock).mockResolvedValue(mintAccountInfo("spl-token-2022"));
    setupBuildMock();

    await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "spl", assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
    } as TransactionIntent);

    const command = buildVersionedTransaction.mock.calls[0][2].model.commandDescriptor.command;
    expect(command.tokenProgram).toBe("spl-token-2022");
    expect(command.mintAddress).toBe("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
  });

  it.each(["token.approve", "token.revoke"] as const)(
    "measures %s on the program the mint is owned by",
    async type => {
      const api = createMockApi([5000]);
      (api.getAccountInfo as jest.Mock).mockResolvedValue(mintAccountInfo("spl-token-2022"));
      setupBuildMock();

      await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
        intentType: "transaction",
        type,
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 1000n,
        asset: {
          type: "spl-token",
          assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        },
      } as unknown as TransactionIntent);

      const command = buildVersionedTransaction.mock.calls[0][2].model.commandDescriptor.command;
      expect(command.tokenProgram).toBe("spl-token-2022");
    },
  );

  it("computes the transfer fee of a Token-2022 mint that levies one", async () => {
    const api = createMockApi([5000]);
    (api.getAccountInfo as jest.Mock).mockResolvedValue(
      mintAccountInfo("spl-token-2022", [
        {
          extension: "transferFeeConfig",
          state: {
            newerTransferFee: { epoch: 0, maximumFee: 1000000, transferFeeBasisPoints: 100 },
            olderTransferFee: { epoch: 0, maximumFee: 1000000, transferFeeBasisPoints: 100 },
          },
        },
      ]),
    );
    (api.getEpochInfo as jest.Mock).mockResolvedValue({ epoch: 10 });
    setupBuildMock();

    const result = await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "spl", assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
    } as TransactionIntent);

    expect(result.parameters?.transferFee).toMatchObject({ feeBps: 100, maxTransferFee: 1000000 });
    expect((result.parameters?.transferFee as { transferFee: number }).transferFee).toBeGreaterThan(
      0,
    );
  });

  it("measures a partner-built transaction rather than a dummy one", async () => {
    const api = createMockApi([7000]);
    setupBuildMock();

    const result = await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: "",
      amount: 0n,
      asset: { type: "native" },
      data: { type: "buffer", value: Buffer.from(PARTNER_RAW_TX, "base64") },
    } as unknown as TransactionIntent);

    expect(result).toEqual({ value: 7000n });
    expect(buildVersionedTransaction).not.toHaveBeenCalled();
  });

  it("prices an unsigned partner transaction on a refreshed blockhash", async () => {
    const api = createMockApi([7000]);
    setupBuildMock();

    await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: "",
      amount: 0n,
      asset: { type: "native" },
      data: { type: "buffer", value: Buffer.from(PARTNER_RAW_TX, "base64") },
    } as unknown as TransactionIntent);

    const [message] = (api.getFeeForMessage as jest.Mock).mock.calls[0];
    expect(blockhashOf(message)).toBe(NEW_BLOCKHASH);
  });

  it("prices a transaction another signer still signs on the partner's blockhash", async () => {
    const api = createMockApi([7000]);
    const partnerBlockhash = "BNrsuybC7PXC2KLaUB9XK9LLqcP3odbiUX13PmumJMas";
    const coSigned = compileUnsignedTransaction({
      payer: TEST_RECIPIENT,
      blockhash: partnerBlockhash,
      instructions: [
        {
          programAddress: SYSTEM_PROGRAM_ADDRESS,
          accounts: [
            { address: address(TEST_ADDRESS), role: AccountRole.WRITABLE_SIGNER },
            { address: address(TEST_RECIPIENT), role: AccountRole.WRITABLE },
          ],
          data: Uint8Array.from([2, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]),
        },
      ],
    });

    await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: "",
      amount: 0n,
      asset: { type: "native" },
      data: { type: "buffer", value: Buffer.from(serializeTransaction(coSigned)) },
    } as unknown as TransactionIntent);

    const [message] = (api.getFeeForMessage as jest.Mock).mock.calls[0];
    expect(blockhashOf(message)).toBe(partnerBlockhash);
    expect(api.getLatestBlockhash).not.toHaveBeenCalled();
  });

  it("adds the recipient's ATA rent when the transfer has to create it", async () => {
    const api = createMockApi([5000]);
    (api.getAccountInfo as jest.Mock).mockResolvedValue(mintAccountInfo("spl-token"));
    (api.getMinimumBalanceForRentExemption as jest.Mock).mockResolvedValue(2_039_280);
    setupBuildMock();

    const result = await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "spl", assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
    } as TransactionIntent);

    expect(result.value).toBe(5000n + 2_039_280n);
    expect(result.parameters?.tokenAccountDeposit).toBe(2_039_280n);
  });

  it("charges the rent of the token account it opens and reports it apart", async () => {
    const api = createMockApi([5000]);
    (api.getAccountInfo as jest.Mock).mockResolvedValue(mintAccountInfo("spl-token"));
    (api.getMinimumBalanceForRentExemption as jest.Mock).mockResolvedValue(2_039_280);
    setupBuildMock();

    const result = await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "token.createATA",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 0n,
      asset: {
        type: "spl",
        assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        assetOwner: TEST_ADDRESS,
      },
    } as unknown as TransactionIntent);

    expect(result.value).toBe(5000n + 2_039_280n);
    expect(result.parameters?.tokenAccountDeposit).toBe(2_039_280n);
    expect((api.getAccountInfo as jest.Mock).mock.calls).toHaveLength(1);
  });

  it("prices a transfer whose recipient holds another token instead of throwing", async () => {
    const api = createMockApi([5000]);
    (api.getAccountInfo as jest.Mock).mockResolvedValue(mintAccountInfo("spl-token"));
    setupBuildMock();

    const result = await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1n,
      asset: {
        type: "spl-token",
        assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        assetOwner: TEST_ADDRESS,
      },
    } as unknown as TransactionIntent);

    expect(result.value).toBe(5000n);
    expect(result.parameters?.recipientTokenAccount).toBeUndefined();
  });

  describe("recipient token destination", () => {
    const splSend = {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1n,
      asset: {
        type: "spl-token",
        assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        assetOwner: TEST_ADDRESS,
      },
    } as unknown as TransactionIntent;

    function mockedApi(): ChainAPI {
      const api = createMockApi([5000]);
      (api.getAccountInfo as jest.Mock).mockResolvedValue(mintAccountInfo("spl-token"));
      (api.getMinimumBalanceForRentExemption as jest.Mock).mockResolvedValue(2_039_280);
      setupBuildMock();
      return api;
    }

    it("names an existing token account, with no rent to pay", async () => {
      resolveRecipientDescriptor.mockResolvedValueOnce({
        shouldCreateAsAssociatedTokenAccount: false,
        tokenAccAddress: "recipient-ata",
        walletAddress: TEST_RECIPIENT,
        userInputType: "sol",
      });

      expect(await estimateFees(TEST_LOGGER, mockedApi(), TEST_CONFIG, splSend)).toEqual({
        value: 5000n,
        parameters: { recipientTokenAccount: "recipient-ata", userInputType: "sol" },
      });
    });

    it("prices the transfer alone when the recipient holds another token", async () => {
      const { SolanaTokenAccountHoldsAnotherToken } = jest.requireActual("../../errors");
      resolveRecipientDescriptor.mockRejectedValueOnce(new SolanaTokenAccountHoldsAnotherToken());

      expect(await estimateFees(TEST_LOGGER, mockedApi(), TEST_CONFIG, splSend)).toEqual({
        value: 5000n,
      });
    });

    it("lets any other failure surface", async () => {
      resolveRecipientDescriptor.mockRejectedValueOnce(new Error("network down"));

      await expect(estimateFees(TEST_LOGGER, mockedApi(), TEST_CONFIG, splSend)).rejects.toThrow(
        "network down",
      );
    });
  });

  it("charges no rent to approve", async () => {
    const api = createMockApi([5000]);
    (api.getAccountInfo as jest.Mock).mockResolvedValue(mintAccountInfo("spl-token"));
    (api.getMinimumBalanceForRentExemption as jest.Mock).mockResolvedValue(2_039_280);
    setupBuildMock();

    const result = await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "token.approve",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000n,
      asset: {
        type: "spl",
        assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        assetOwner: TEST_ADDRESS,
      },
    } as unknown as TransactionIntent);

    expect(result.value).toBe(5000n);
  });

  it("sizes the ATA rent from the mint's extensions", async () => {
    const api = createMockApi([5000]);
    (api.getAccountInfo as jest.Mock).mockResolvedValue(
      mintAccountInfo("spl-token-2022", [
        {
          extension: "transferFeeConfig",
          state: {
            newerTransferFee: { epoch: 0, maximumFee: 0, transferFeeBasisPoints: 0 },
            olderTransferFee: { epoch: 0, maximumFee: 0, transferFeeBasisPoints: 0 },
          },
        },
      ]),
    );
    setupBuildMock();

    await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "spl", assetReference: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
    } as TransactionIntent);

    const [dataLength] = (api.getMinimumBalanceForRentExemption as jest.Mock).mock.calls[0];
    expect(dataLength).toBeGreaterThan(165);
  });

  it("should propagate errors from estimateTxFee", async () => {
    buildVersionedTransaction.mockRejectedValueOnce(new Error("RPC error"));

    const api = createMockApi([5000]);
    await expect(
      estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 1000000n,
        asset: { type: "native" },
      }),
    ).rejects.toThrow("RPC error");
  });

  it("should estimate fees for staking intent types", async () => {
    const api = createMockApi([5000]);
    const result = await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "staking",
      type: "stake.createAccount",
      mode: "delegate",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      valAddress: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "native" },
    } as StakingTransactionIntent);
    expect(result.value).toBe(5000n);
  });

  it("holds back the future undelegate and withdraw on a creation", async () => {
    const api = createMockApi([5000]);
    (api.getMinimumBalanceForRentExemption as jest.Mock).mockResolvedValue(2_282_880);
    setupBuildMock();

    const result = await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "staking",
      type: "stake.createAccount",
      mode: "delegate",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      valAddress: TEST_RECIPIENT,
      amount: 0n,
      useAllAmount: true,
      asset: { type: "native" },
    } as StakingTransactionIntent);

    expect(result.parameters?.reserve).toBe(5000n + 10000n);
    expect(result.parameters?.stakeAccountRent).toBe(2_282_880n);
  });

  it("holds nothing back on a split, which opens no new reserve", async () => {
    const api = createMockApi([5000]);
    setupBuildMock();

    const result = await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "staking",
      type: "stake.split",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000n,
      asset: { type: "native" },
    } as unknown as StakingTransactionIntent);

    expect(result.parameters?.reserve).toBeUndefined();
  });

  it("resolves the stake account a split opens", async () => {
    const api = createMockApi([5000]);

    const result = await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
      intentType: "staking",
      type: "stake.split",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "native" },
      data: { type: "stakeAccountSeed", value: "seed-abc" },
    } as unknown as StakingTransactionIntent);

    expect(result.parameters?.stakeAccountAddress).toEqual(expect.any(String));
    expect(result.parameters?.stakeAccountRent).toBeUndefined();
  });

  it.each(["stake.createAccount", "stake.withdraw", "stake.split"] as const)(
    "prices %s as a stake kind even though it arrives as a plain transaction intent",
    async type => {
      const api = createMockApi([5000]);
      setupBuildMock();

      await estimateFees(TEST_LOGGER, api, TEST_CONFIG, {
        intentType: "transaction",
        type,
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 1000n,
        asset: { type: "native" },
      } as unknown as TransactionIntent);

      expect(buildVersionedTransaction.mock.calls[0][2].model.kind).toBe(type);
    },
  );
});

describe("estimateTxFee", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return fee for a transfer transaction", async () => {
    const api = createMockApi([5000]);
    setupBuildMock();

    const fee = await estimateTxFee(TEST_LOGGER, api, TEST_CONFIG, TEST_ADDRESS, "transfer");

    expect(fee).toBe(5000);
    expect(api.getFeeForMessage).toHaveBeenCalledTimes(1);
  });

  it("should retry with new blockhash when first fee is null", async () => {
    jest.useFakeTimers();
    const api = createMockApi([null, 7000]);
    setupBuildMock();

    const feePromise = estimateTxFee(TEST_LOGGER, api, TEST_CONFIG, TEST_ADDRESS, "transfer");
    await jest.advanceTimersByTimeAsync(6000);
    const fee = await feePromise;

    expect(fee).toBe(7000);
    expect(api.getFeeForMessage).toHaveBeenCalledTimes(2);
    const [, [retriedMessage]] = (api.getFeeForMessage as jest.Mock).mock.calls;
    expect(blockhashOf(retriedMessage)).toBe(NEW_BLOCKHASH);
    jest.useRealTimers();
  });

  it("should fallback to DEFAULT_TX_FEE (5000) when retry also returns non-number", async () => {
    jest.useFakeTimers();
    const api = createMockApi([null, null]);
    setupBuildMock();

    const feePromise = estimateTxFee(TEST_LOGGER, api, TEST_CONFIG, TEST_ADDRESS, "transfer");
    await jest.advanceTimersByTimeAsync(6000);
    const fee = await feePromise;

    expect(fee).toBe(5000);
    jest.useRealTimers();
  });

  it.each([
    "transfer",
    "stake.createAccount",
    "stake.delegate",
    "stake.undelegate",
    "stake.withdraw",
    "token.transfer",
    "token.approve",
    "token.revoke",
    "stake.split",
    "token.createATA",
  ] as const)("should build a %s dummy transaction and return its fee", async kind => {
    const api = createMockApi([5000]);
    setupBuildMock();

    const fee = await estimateTxFee(TEST_LOGGER, api, TEST_CONFIG, TEST_ADDRESS, kind);

    expect(fee).toBe(5000);
    const tx = buildVersionedTransaction.mock.calls[0][2];
    expect(tx.model.kind).toBe(kind);
  });

  it("should throw for raw kind (not implemented)", async () => {
    setupBuildMock();
    const api = createMockApi([5000]);

    await expect(estimateTxFee(TEST_LOGGER, api, TEST_CONFIG, TEST_ADDRESS, "raw")).rejects.toThrow(
      "not implemented",
    );
  });

  it("should timeout after 5 retries when blockhash never changes", async () => {
    jest.useFakeTimers();
    const api = {
      getFeeForMessage: jest.fn().mockResolvedValue(null),
      getLatestBlockhash: jest.fn().mockResolvedValue({
        blockhash: OLD_BLOCKHASH,
        lastValidBlockHeight: 100,
      }),
    } as unknown as ChainAPI;
    setupBuildMock(OLD_BLOCKHASH);

    const feePromise = estimateTxFee(TEST_LOGGER, api, TEST_CONFIG, TEST_ADDRESS, "transfer").catch(
      (e: Error) => e,
    );
    await jest.advanceTimersByTimeAsync(30_000);
    const result = await feePromise;

    expect(result).toBeInstanceOf(Error);
    expect((result as Error).message).toBe("next blockhash timeout");
    jest.useRealTimers();
  });

  it("should succeed on retry when new blockhash appears after a few attempts", async () => {
    jest.useFakeTimers();
    let blockhashCallCount = 0;
    const api = {
      getFeeForMessage: jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(8000),
      getLatestBlockhash: jest.fn().mockImplementation(() => {
        blockhashCallCount++;
        return Promise.resolve({
          blockhash: blockhashCallCount >= 2 ? FRESH_BLOCKHASH : OLD_BLOCKHASH,
          lastValidBlockHeight: 100,
        });
      }),
    } as unknown as ChainAPI;
    setupBuildMock(OLD_BLOCKHASH);

    const feePromise = estimateTxFee(TEST_LOGGER, api, TEST_CONFIG, TEST_ADDRESS, "transfer");
    for (let i = 0; i < 3; i++) {
      await jest.advanceTimersByTimeAsync(6000);
    }
    const fee = await feePromise;

    expect(fee).toBe(8000);
    jest.useRealTimers();
  });
});

describe("estimateFees of a stake creation, when the network gives no fee", () => {
  const CONFIG_WITHOUT_RETRY_DELAY = { ...TEST_CONFIG, fees: { blockhashRetryDelayMs: 0 } };
  const RENT = 2_282_880;
  const DEFAULT_FEE = 5000;
  const NETWORK_FEE = 7000;
  type FeeAnswersByMessageKind = Partial<Record<string, Array<number | null | Error>>>;

  function apiAnswering(answers: FeeAnswersByMessageKind): ChainAPI {
    const asked: Record<string, number> = {};
    return {
      getFeeForMessage: jest.fn().mockImplementation((message: Uint8Array) => {
        const kind = labelOf(message);
        const sequence = answers[kind] ?? [NETWORK_FEE];
        const attempt = asked[kind] ?? 0;
        asked[kind] = attempt + 1;
        const answer = sequence[Math.min(attempt, sequence.length - 1)];
        return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
      }),
      getLatestBlockhash: jest.fn().mockResolvedValue({
        blockhash: NEW_BLOCKHASH,
        lastValidBlockHeight: 100,
      }),
      getMinimumBalanceForRentExemption: jest.fn().mockResolvedValue(RENT),
    } as unknown as ChainAPI;
  }

  function estimateCreation(api: ChainAPI) {
    return estimateFees(TEST_LOGGER, api, CONFIG_WITHOUT_RETRY_DELAY, {
      intentType: "staking",
      type: "stake.createAccount",
      mode: "delegate",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      valAddress: TEST_RECIPIENT,
      amount: 0n,
      useAllAmount: true,
      asset: { type: "native" },
    } as StakingTransactionIntent);
  }

  beforeEach(() => {
    jest.clearAllMocks();
    buildVersionedTransaction.mockImplementation(
      async (_logger: unknown, _address: string, tx: { model: { kind: string } }) => [
        onChainTx(OLD_BLOCKHASH, tx.model.kind),
        {},
        jest.fn(),
      ],
    );
  });

  it("reports no default when the network gave every fee", async () => {
    const result = await estimateCreation(apiAnswering({}));

    expect(result.value).toBe(BigInt(NETWORK_FEE));
    expect(result.parameters?.reserve).toBe(BigInt(3 * NETWORK_FEE));
    expect(result.parameters).not.toHaveProperty("defaultFeeUsed");
  });

  it("reports no default when the retry on a new blockhash gave the fees", async () => {
    const result = await estimateCreation(
      apiAnswering({
        "stake.createAccount": [null, NETWORK_FEE],
        "stake.undelegate": [null, NETWORK_FEE],
        "stake.withdraw": [null, NETWORK_FEE],
      }),
    );

    expect(result.parameters?.reserve).toBe(BigInt(3 * NETWORK_FEE));
    expect(result.parameters).not.toHaveProperty("defaultFeeUsed");
  });

  it.each(["stake.createAccount", "stake.undelegate", "stake.withdraw"])(
    "reports the default, and prices it in, when the network gives no fee for %s even on the retry",
    async kind => {
      const twoNetworkFeesAndOneDefault = BigInt(2 * NETWORK_FEE + DEFAULT_FEE);
      const result = await estimateCreation(apiAnswering({ [kind]: [null] }));

      expect(result.parameters?.defaultFeeUsed).toBe(true);
      expect(result.value).toBe(BigInt(kind === "stake.createAccount" ? DEFAULT_FEE : NETWORK_FEE));
      expect(result.parameters?.reserve).toBe(twoNetworkFeesAndOneDefault);
    },
  );

  it("leaves a failed pricing of the unstake to its zero reserve, which is not a default fee", async () => {
    const result = await estimateCreation(
      apiAnswering({ "stake.withdraw": [new Error("RPC unavailable")] }),
    );

    expect(result.parameters?.reserve).toBe(BigInt(NETWORK_FEE));
    expect(result.parameters).not.toHaveProperty("defaultFeeUsed");
  });

  describe("unstakeReserve, which the validation reads on its own", () => {
    it("is the fee of the undelegation and of the withdrawal", async () => {
      await expect(
        unstakeReserve(TEST_LOGGER, apiAnswering({}), CONFIG_WITHOUT_RETRY_DELAY, TEST_ADDRESS),
      ).resolves.toBe(BigInt(2 * NETWORK_FEE));
    });

    it("still counts the default fee for a transaction that the network did not price", async () => {
      const api = apiAnswering({ "stake.withdraw": [null] });

      await expect(
        unstakeReserve(TEST_LOGGER, api, CONFIG_WITHOUT_RETRY_DELAY, TEST_ADDRESS),
      ).resolves.toBe(BigInt(NETWORK_FEE + DEFAULT_FEE));
    });

    it("is zero when the pricing fails", async () => {
      const api = apiAnswering({ "stake.undelegate": [new Error("RPC unavailable")] });

      await expect(
        unstakeReserve(TEST_LOGGER, api, CONFIG_WITHOUT_RETRY_DELAY, TEST_ADDRESS),
      ).resolves.toBe(0n);
    });
  });
});
