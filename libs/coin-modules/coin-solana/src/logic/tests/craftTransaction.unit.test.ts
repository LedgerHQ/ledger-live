import { TEST_LOGGER } from "../../test/logger";
import type {
  StakingTransactionIntent,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/types";
import { SYSTEM_PROGRAM_ADDRESS } from "@solana-program/system";
import { AccountRole, address as toAddress } from "@solana/kit";
import type { DeepPartialReturn } from "@ledgerhq/coin-module-framework/test/utils";
import {
  BlockhashWithExpiryBlockHeight,
  PublicKey,
  RecentPrioritizationFees,
  SystemProgram,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import { SolanaTokenAccountHoldsAnotherToken } from "../../errors";
import { transaction } from "../../__tests__/fixtures/helpers.fixture";
import type { ChainAPI } from "../../network";
import {
  buildTransferInstructions,
  buildTokenTransferInstructions,
  buildStakeCreateAccountInstructions,
  buildStakeDelegateInstructions,
  buildStakeUndelegateInstructions,
  buildStakeWithdrawInstructions,
  getMaybeTokenMint,
  getMaybeTokenAccount,
} from "../../network/chain/web3";
import { findAssociatedTokenAccountAddress } from "../../helpers/token";
import type { SolanaTokenProgram, Transaction } from "../../types";
import {
  compileUnsignedTransaction,
  getRecentBlockhash,
  getRequiredSigners,
  serializeTransaction,
  signatureBytes,
  withSignature,
} from "../../network/chain/transaction";
import { DUMMY_SIGNATURE } from "../../utils";
import { buildVersionedTransaction, craftTransaction } from "../craftTransaction";
import BigNumber from "bignumber.js";
import { getStakeAccounts, type StakeAccount } from "../../network/chain/stake-activation/rpc";
import { TEST_CONFIG } from "../../test/coinConfig";
import { DEFAULT_COMPUTE_UNIT_MARGIN } from "../../constants";

function stakeAccountFixture({
  address,
  lamports,
  rentExemptReserve,
  activation = { state: "inactive", active: 0, activating: 0 },
}: {
  address: string;
  lamports: number;
  rentExemptReserve: number;
  activation?: { state: string; active: number; activating: number };
}): StakeAccount {
  return {
    account: {
      onChainAcc: { pubkey: address, account: { lamports } },
      info: { meta: { rentExemptReserve: new BigNumber(rentExemptReserve) } },
    },
    activation,
  } as unknown as StakeAccount;
}

jest.mock("../../network/chain/web3", () => ({
  ...jest.requireActual("../../network/chain/web3"),
  buildTransferInstructions: jest.fn().mockResolvedValue([]),
  buildTokenTransferInstructions: jest.fn().mockResolvedValue([]),
  buildStakeCreateAccountInstructions: jest.fn().mockResolvedValue([]),
  buildStakeDelegateInstructions: jest.fn().mockResolvedValue([]),
  buildStakeUndelegateInstructions: jest.fn().mockResolvedValue([]),
  buildStakeWithdrawInstructions: jest.fn().mockResolvedValue([]),
  getStakeAccountAddressWithSeed: jest
    .fn()
    .mockResolvedValue("StakeAccAddr1111111111111111111111111111111"),
  getStakeAccountMinimumBalanceForRentExemption: jest.fn().mockResolvedValue(2_282_880),
  getMaybeMintAccount: jest.fn(),
  getMaybeTokenMint: jest.fn(),
  getMaybeTokenAccount: jest.fn(),
}));

jest.mock("../../helpers/token", () => ({
  ...jest.requireActual("../../helpers/token"),
  findAssociatedTokenAccountAddress: jest.fn(),
}));

jest.mock("../../stakeAccountSeed", () => ({
  createStakeAccountSeed: jest.fn().mockReturnValue("test-seed-123"),
}));

jest.mock("../../network/chain/stake-activation/rpc", () => ({
  getStakeAccounts: jest.fn().mockResolvedValue([]),
}));

const mockedBuildTransferInstructions = jest.mocked(buildTransferInstructions);
const mockedBuildTokenTransferInstructions = jest.mocked(buildTokenTransferInstructions);
const mockedBuildStakeCreateAccountInstructions = jest.mocked(buildStakeCreateAccountInstructions);
const mockedBuildStakeDelegateInstructions = jest.mocked(buildStakeDelegateInstructions);
const mockedBuildStakeUndelegateInstructions = jest.mocked(buildStakeUndelegateInstructions);
const mockedBuildStakeWithdrawInstructions = jest.mocked(buildStakeWithdrawInstructions);
const mockedGetMaybeTokenMint = getMaybeTokenMint as unknown as jest.MockedFunction<
  DeepPartialReturn<(address: string, api: ChainAPI) => ReturnType<typeof getMaybeTokenMint>>
>;

function mintOf(info: Record<string, unknown>, program = "spl-token") {
  return { info, onChainAcc: { data: { program } } } as never;
}
const mockedGetMaybeTokenAccount = getMaybeTokenAccount as jest.MockedFunction<
  DeepPartialReturn<typeof getMaybeTokenAccount>
>;
const mockedFindAssociatedTokenAccountAddress = jest.mocked(findAssociatedTokenAccountAddress);

const TEST_ADDRESS = "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM";
const TEST_RECIPIENT = "AjmMiagw33Ad4WdPR3y2QWsDXaLxmsiSZEpMfpT1Q9uZ";
const TEST_BLOCKHASH = "EEbZs6DmDyDjucyYbo3LwVJU7pQYuVopYcYTSEZXskW3";

// ---------------------------------------------------------------------------
// craftTransaction
// ---------------------------------------------------------------------------

const PREBUILT_TX =
  "AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEDNzWs4isgmR+LEHY8ZcgBBLMnC4ckD1iuhSa2/Y+69I91oyGFaAZ/9w4srgx9KoqiHtPM6Vur7h4D6XVoSgrEhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALt5JNk+MAN8BXYrlkxMEL1C/sM3+ZFYwZw4eofBOKp4BAgIAAQwCAAAAgJaYAAAAAAA=";
const PREBUILT_FEE_PAYER = "4iWtrn54zi89sHQv6xHyYwDsrPJvqcSKRJGBLrbErCsx";

describe("craftTransaction — partner-built transaction", () => {
  const mockGetLatestBlockhash = jest.fn() as jest.MockedFunction<ChainAPI["getLatestBlockhash"]>;
  const mockGetFeeForMessage = jest.fn() as jest.MockedFunction<ChainAPI["getFeeForMessage"]>;
  const api = {
    getLatestBlockhash: mockGetLatestBlockhash,
    getFeeForMessage: mockGetFeeForMessage,
  } as unknown as ChainAPI;

  const intent = {
    intentType: "transaction",
    type: "send",
    sender: PREBUILT_FEE_PAYER,
    recipient: "",
    amount: 0n,
    asset: { type: "native" },
    data: { type: "buffer", value: Buffer.from(PREBUILT_TX, "base64") },
  } as unknown as TransactionIntent;

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetLatestBlockhash.mockResolvedValue({
      blockhash: TEST_BLOCKHASH,
      lastValidBlockHeight: 280064048,
    });
    mockGetFeeForMessage.mockResolvedValue(5000);
  });

  it("signs the partner's bytes rather than crafting from the intent", async () => {
    const result = await craftTransaction(api, TEST_CONFIG, intent);

    const deserialized = VersionedTransaction.deserialize(
      Buffer.from(result.transaction, "base64"),
    );
    expect(deserialized.message.staticAccountKeys[0].toBase58()).toBe(PREBUILT_FEE_PAYER);
    expect(result.details?.estimatedFee).toBe("5000");
    expect(buildTransferInstructions).not.toHaveBeenCalled();
  });

  it("refreshes the blockhash while the transaction is still unsigned", async () => {
    const result = await craftTransaction(api, TEST_CONFIG, intent);

    const deserialized = VersionedTransaction.deserialize(
      Buffer.from(result.transaction, "base64"),
    );
    expect(deserialized.message.recentBlockhash).toBe(TEST_BLOCKHASH);
    expect(result.details?.recentBlockhash).toBe(TEST_BLOCKHASH);
    expect(result.details?.lastValidBlockHeight).toBe(280064048);
  });

  it("keeps the blockhash of a transaction already signed, with no unrelated expiry", async () => {
    const signed = VersionedTransaction.deserialize(Buffer.from(PREBUILT_TX, "base64"));
    signed.signatures[0] = Buffer.alloc(64, 7);

    const result = await craftTransaction(api, TEST_CONFIG, {
      ...intent,
      data: { type: "buffer", value: Buffer.from(signed.serialize()) },
    } as unknown as TransactionIntent);

    expect(result.details?.recentBlockhash).toBe(signed.message.recentBlockhash);
    expect(result.details).not.toHaveProperty("lastValidBlockHeight");
    expect(mockGetLatestBlockhash).not.toHaveBeenCalled();
  });

  it("honours custom fees without asking the chain", async () => {
    const result = await craftTransaction(api, TEST_CONFIG, intent, { value: 12345n });

    expect(result.details?.estimatedFee).toBe("12345");
    expect(mockGetFeeForMessage).not.toHaveBeenCalled();
  });

  // The partner pays the fees (index 0) and TEST_ADDRESS signs second, as in a gasless swap;
  // TEST_RECIPIENT is in the transaction without signing it.
  const partnerBlockhash = "BNrsuybC7PXC2KLaUB9XK9LLqcP3odbiUX13PmumJMas";
  const coSignedIntent = (sender: string) => {
    const coSigned = new VersionedTransaction(
      new TransactionMessage({
        payerKey: new PublicKey(PREBUILT_FEE_PAYER),
        recentBlockhash: partnerBlockhash,
        instructions: [
          SystemProgram.transfer({
            fromPubkey: new PublicKey(TEST_ADDRESS),
            toPubkey: new PublicKey(TEST_RECIPIENT),
            lamports: 1,
          }),
        ],
      }).compileToV0Message(),
    );
    return {
      ...intent,
      sender,
      data: { type: "buffer", value: Buffer.from(coSigned.serialize()) },
    } as unknown as TransactionIntent;
  };

  it("accepts a transaction the sender co-signs while a partner pays the fees", async () => {
    const result = await craftTransaction(api, TEST_CONFIG, coSignedIntent(TEST_ADDRESS));

    const crafted = VersionedTransaction.deserialize(Buffer.from(result.transaction, "base64"));
    expect(crafted.message.staticAccountKeys[0].toBase58()).toBe(PREBUILT_FEE_PAYER);
    // The partner signs after the sender, so its bytes, blockhash included, are left untouched.
    expect(crafted.message.recentBlockhash).toBe(partnerBlockhash);
    // The kept blockhash's expiry is unknown, so no unrelated one is reported.
    expect(result.details?.recentBlockhash).toBe(partnerBlockhash);
    expect(result.details).not.toHaveProperty("lastValidBlockHeight");
    expect(mockGetLatestBlockhash).not.toHaveBeenCalled();
  });

  it("refuses a sender that appears in the transaction without signing it", async () => {
    await expect(
      craftTransaction(api, TEST_CONFIG, coSignedIntent(TEST_RECIPIENT)),
    ).rejects.toThrow("Sender is not a signer of the transaction");
  });

  it("refuses a transaction the sender does not sign", async () => {
    await expect(
      craftTransaction(api, TEST_CONFIG, { ...intent, sender: TEST_ADDRESS } as TransactionIntent),
    ).rejects.toThrow("Sender is not a signer of the transaction");
  });

  it("refuses bytes it cannot deserialize", async () => {
    await expect(
      craftTransaction(api, TEST_CONFIG, {
        ...intent,
        data: { type: "buffer", value: Buffer.from("bm90LWEtdHJhbnNhY3Rpb24=", "base64") },
      } as unknown as TransactionIntent),
    ).rejects.toThrow("Invalid or unsupported raw transaction");
  });
});

describe("craftTransaction", () => {
  const mockGetLatestBlockhash = jest.fn() as jest.MockedFunction<ChainAPI["getLatestBlockhash"]>;
  const mockGetFeeForMessage = jest.fn() as jest.MockedFunction<ChainAPI["getFeeForMessage"]>;

  const api = {
    getLatestBlockhash: mockGetLatestBlockhash,
    getFeeForMessage: mockGetFeeForMessage,
  } as unknown as ChainAPI;

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should craft a valid base64-encoded transaction with correct payer and blockhash", async () => {
    mockGetLatestBlockhash.mockResolvedValue({
      blockhash: TEST_BLOCKHASH,
      lastValidBlockHeight: 280064048,
    });
    mockGetFeeForMessage.mockResolvedValue(5000);

    const result = await craftTransaction(api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "native" },
    });

    const deserialized = VersionedTransaction.deserialize(
      Buffer.from(result.transaction, "base64"),
    );
    expect(deserialized.message.staticAccountKeys[0].toBase58()).toBe(TEST_ADDRESS);
    expect(deserialized.message.recentBlockhash).toBe(TEST_BLOCKHASH);
    expect(result.details?.recentBlockhash).toBe(TEST_BLOCKHASH);
    expect(result.details?.lastValidBlockHeight).toBe(280064048);
    expect(result.details?.estimatedFee).toBe("5000");
  });

  it("should use custom fees when provided and skip getFeeForMessage", async () => {
    mockGetLatestBlockhash.mockResolvedValue({
      blockhash: TEST_BLOCKHASH,
      lastValidBlockHeight: 280064048,
    });

    const result = await craftTransaction(
      api,
      TEST_CONFIG,
      {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 1000000n,
        asset: { type: "native" },
      },
      { value: 10000n },
    );

    expect(result.details?.estimatedFee).toBe("10000");
    expect(mockGetFeeForMessage).not.toHaveBeenCalled();
  });

  it("should throw for invalid sender address", async () => {
    await expect(
      craftTransaction(api, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: "invalid!!!",
        recipient: TEST_RECIPIENT,
        amount: 1000000n,
        asset: { type: "native" },
      }),
    ).rejects.toThrow("Invalid sender address");
  });

  it("should throw for invalid recipient address", async () => {
    await expect(
      craftTransaction(api, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: "invalid!!!",
        amount: 1000000n,
        asset: { type: "native" },
      }),
    ).rejects.toThrow("Invalid recipient address");
  });

  it("should throw for amount exceeding MAX_SAFE_INTEGER", async () => {
    await expect(
      craftTransaction(api, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: BigInt(Number.MAX_SAFE_INTEGER) + 1n,
        asset: { type: "native" },
      }),
    ).rejects.toThrow("Amount exceeds safe integer range");
  });

  it("should throw for unsupported intent types", async () => {
    await expect(
      craftTransaction(api, TEST_CONFIG, {
        intentType: "unknown",
        type: "unknown",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 1000000n,
        asset: { type: "native" },
      } as TransactionIntent),
    ).rejects.toThrow("Unsupported intent type: unknown");
  });

  it("should fallback to default fee (5000) when getFeeForMessage returns null", async () => {
    mockGetLatestBlockhash.mockResolvedValue({
      blockhash: TEST_BLOCKHASH,
      lastValidBlockHeight: 280064048,
    });
    mockGetFeeForMessage.mockResolvedValue(null);

    const result = await craftTransaction(api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "native" },
    });

    expect(result.details?.estimatedFee).toBe("5000");
  });

  it("should pass memo through to transfer command", async () => {
    mockGetLatestBlockhash.mockResolvedValue({
      blockhash: TEST_BLOCKHASH,
      lastValidBlockHeight: 280064048,
    });
    mockGetFeeForMessage.mockResolvedValue(5000);

    await craftTransaction(api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000000n,
      asset: { type: "native" },
      memo: { type: "string", kind: "text", value: "test memo" },
    });

    expect(mockedBuildTransferInstructions).toHaveBeenCalledWith(
      api,
      expect.objectContaining({ memo: "test memo" }),
      DEFAULT_COMPUTE_UNIT_MARGIN,
    );
  });

  describe("Token-2022 transfer fee", () => {
    const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
    const CWIF_MINT = "7atgF8KQo4wJrD5ATGX7t1V2zVvykPJbFfNeVf1icFv1";
    const SENDER_ATA = "AjmMiagw33Ad4WdPR3y2QWsDXaLxmsiSZEpMfpT1Q9uZ";

    function setupTokenMocks(opts: {
      mintDecimals?: number;
      tokenProgram?: SolanaTokenProgram;
      transferFeeConfig?:
        | {
            newerTransferFee: { epoch: number; maximumFee: number; transferFeeBasisPoints: number };
            olderTransferFee: { epoch: number; maximumFee: number; transferFeeBasisPoints: number };
          }
        | undefined;
      recipientAtaExists?: boolean;
      currentEpoch?: number;
    }) {
      const {
        mintDecimals = 6,
        tokenProgram = "spl-token-2022",
        transferFeeConfig,
        recipientAtaExists = true,
        currentEpoch = 100,
      } = opts;

      const extensions = transferFeeConfig
        ? [
            {
              extension: "transferFeeConfig",
              state: {
                ...transferFeeConfig,
                transferFeeConfigAuthority: null,
                withdrawWithheldAuthority: null,
                withheldAmount: 0,
              },
            },
          ]
        : undefined;

      mockedGetMaybeTokenMint.mockResolvedValue(
        mintOf(
          {
            decimals: mintDecimals,
            supply: "1000000000",
            isInitialized: true,
            mintAuthority: null,
            freezeAuthority: null,
            extensions,
          },
          tokenProgram,
        ),
      );
      mockedGetMaybeTokenAccount.mockImplementation(async address =>
        address === TEST_RECIPIENT || !recipientAtaExists ? undefined : { mint: CWIF_MINT },
      );
      mockedFindAssociatedTokenAccountAddress.mockReturnValue(SENDER_ATA);
      mockedBuildTokenTransferInstructions.mockResolvedValue([]);

      const mockApi = {
        getLatestBlockhash: mockGetLatestBlockhash,
        getFeeForMessage: mockGetFeeForMessage,
        getEpochInfo: jest.fn().mockResolvedValue({ epoch: currentEpoch }),
        connection: {},
      } as unknown as ChainAPI;

      mockGetLatestBlockhash.mockResolvedValue({
        blockhash: TEST_BLOCKHASH,
        lastValidBlockHeight: 280064048,
      });
      mockGetFeeForMessage.mockResolvedValue(5000);

      return mockApi;
    }

    it("should calculate transfer fee for Token-2022 token with transferFeeConfig", async () => {
      const mockApi = setupTokenMocks({
        transferFeeConfig: {
          newerTransferFee: { epoch: 50, maximumFee: 1000000, transferFeeBasisPoints: 100 },
          olderTransferFee: { epoch: 0, maximumFee: 500000, transferFeeBasisPoints: 50 },
        },
        currentEpoch: 100,
      });

      await craftTransaction(mockApi, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 1000n,
        asset: { type: "spl-token-2022", assetReference: CWIF_MINT, assetOwner: TEST_ADDRESS },
      });

      expect(mockedBuildTokenTransferInstructions).toHaveBeenCalledWith(
        mockApi,
        expect.objectContaining({
          extensions: expect.objectContaining({
            transferFee: expect.objectContaining({
              transferFee: expect.any(Number),
              transferAmountIncludingFee: expect.any(Number),
            }),
          }),
        }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });

    it("should not set extensions for SPL token without transfer fee config", async () => {
      const mockApi = setupTokenMocks({
        tokenProgram: "spl-token",
        transferFeeConfig: undefined,
      });

      await craftTransaction(mockApi, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 1000n,
        asset: { type: "spl-token", assetReference: USDC_MINT, assetOwner: TEST_ADDRESS },
      });

      expect(mockedBuildTokenTransferInstructions).toHaveBeenCalledWith(
        mockApi,
        expect.not.objectContaining({
          extensions: expect.anything(),
        }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });

    it("should use computeTransferFeeFromTotal for useAllAmount", async () => {
      const mockApi = setupTokenMocks({
        transferFeeConfig: {
          newerTransferFee: { epoch: 50, maximumFee: 1000000, transferFeeBasisPoints: 100 },
          olderTransferFee: { epoch: 0, maximumFee: 500000, transferFeeBasisPoints: 50 },
        },
        currentEpoch: 100,
      });

      await craftTransaction(mockApi, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 500n,
        useAllAmount: true,
        asset: { type: "spl-token-2022", assetReference: CWIF_MINT, assetOwner: TEST_ADDRESS },
      });

      expect(mockedBuildTokenTransferInstructions).toHaveBeenCalledWith(
        mockApi,
        expect.objectContaining({
          extensions: expect.objectContaining({
            transferFee: expect.objectContaining({
              transferAmountIncludingFee: 500,
            }),
          }),
        }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });

    it("should cap transfer fee at maximumFee for send-all", async () => {
      const mockApi = setupTokenMocks({
        transferFeeConfig: {
          newerTransferFee: { epoch: 50, maximumFee: 2, transferFeeBasisPoints: 5000 },
          olderTransferFee: { epoch: 0, maximumFee: 1, transferFeeBasisPoints: 5000 },
        },
        currentEpoch: 100,
      });

      await craftTransaction(mockApi, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 1000n,
        useAllAmount: true,
        asset: { type: "spl-token-2022", assetReference: CWIF_MINT, assetOwner: TEST_ADDRESS },
      });

      expect(mockedBuildTokenTransferInstructions).toHaveBeenCalledWith(
        mockApi,
        expect.objectContaining({
          extensions: expect.objectContaining({
            transferFee: expect.objectContaining({
              transferFee: 2,
              transferAmountIncludingFee: 1000,
              transferAmountExcludingFee: 998,
            }),
          }),
        }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });

    it("should use olderTransferFee when currentEpoch < newerTransferFee.epoch", async () => {
      const mockApi = setupTokenMocks({
        transferFeeConfig: {
          newerTransferFee: { epoch: 200, maximumFee: 1000000, transferFeeBasisPoints: 500 },
          olderTransferFee: { epoch: 0, maximumFee: 1000000, transferFeeBasisPoints: 100 },
        },
        currentEpoch: 100,
      });

      await craftTransaction(mockApi, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 10000n,
        useAllAmount: true,
        asset: { type: "spl-token-2022", assetReference: CWIF_MINT, assetOwner: TEST_ADDRESS },
      });

      expect(mockedBuildTokenTransferInstructions).toHaveBeenCalledWith(
        mockApi,
        expect.objectContaining({
          extensions: expect.objectContaining({
            transferFee: expect.objectContaining({
              feeBps: 100,
              transferAmountIncludingFee: 10000,
              transferFee: 100,
              transferAmountExcludingFee: 9900,
            }),
          }),
        }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });

    it("should create ATA when recipient does not have one", async () => {
      const mockApi = setupTokenMocks({
        recipientAtaExists: false,
      });

      await craftTransaction(mockApi, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 1000n,
        asset: { type: "spl-token-2022", assetReference: CWIF_MINT, assetOwner: TEST_ADDRESS },
      });

      expect(mockedBuildTokenTransferInstructions).toHaveBeenCalledWith(
        mockApi,
        expect.objectContaining({
          recipientDescriptor: expect.objectContaining({
            shouldCreateAsAssociatedTokenAccount: true,
          }),
        }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });
  });
});

// ---------------------------------------------------------------------------
// buildVersionedTransaction
// ---------------------------------------------------------------------------

function createMockChainApi(blockhash: string, lastValidBlockHeight: number): ChainAPI {
  const mockBlockhash: BlockhashWithExpiryBlockHeight = {
    blockhash,
    lastValidBlockHeight,
  };
  const mockRecentPrioritizationFees: RecentPrioritizationFees[] = [];
  return {
    getLatestBlockhash: jest.fn().mockResolvedValue(mockBlockhash),
    getSimulationComputeUnits: jest.fn().mockResolvedValue(null),
    getRecentPrioritizationFees: jest.fn().mockResolvedValue(mockRecentPrioritizationFees),
  } as unknown as ChainAPI;
}

describe("buildVersionedTransaction", () => {
  const ADDRESS = "Hj69wRzkrFuf1Nby4yzPEFHdsmQdMoVYjvDKZSLjZFEp";
  const CO_SIGNER = "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM";
  const THIRD_SIGNER = "AjmMiagw33Ad4WdPR3y2QWsDXaLxmsiSZEpMfpT1Q9uZ";
  const BLOCKHASH = "DJRuRgQP3BeBNH8WVdF9cppBDj7pQNiVr4ZDnqupRtTC";
  const LAST_VALID_BLOCK_HEIGHT = 1;
  const SIGNATURE = Buffer.alloc(64, 3);
  const OLD_BLOCKHASH = "8RgQBB8zzKkv4iuHMo5F9Ku3rRDGjXbQxd1FgiFzqQ97";
  const VALID_SIGNATURE = Buffer.alloc(64, 9);

  function rawTransaction(blockhash: string, signatures: Buffer[], signers = [ADDRESS]) {
    const unsigned = compileUnsignedTransaction({
      payer: signers[0],
      blockhash,
      instructions: [
        {
          programAddress: SYSTEM_PROGRAM_ADDRESS,
          accounts: signers
            .slice(1)
            .map(signer => ({ address: toAddress(signer), role: AccountRole.READONLY_SIGNER })),
        },
      ],
    });
    const signed = signatures.reduce(
      (tx, signature, index) => withSignature(tx, signers[index], signature),
      unsigned,
    );
    return Buffer.from(serializeTransaction(signed)).toString("base64");
  }

  async function build(raw: string | undefined) {
    return buildVersionedTransaction(
      TEST_LOGGER,
      ADDRESS,
      transaction(raw === undefined ? {} : { raw }),
      createMockChainApi(BLOCKHASH, LAST_VALID_BLOCK_HEIGHT),
      TEST_CONFIG,
    );
  }

  it("decodes the raw transaction and uses it when the user provides it", async () => {
    const raw = rawTransaction(BLOCKHASH, [DUMMY_SIGNATURE]);

    const [solanaTransaction, recentBlockhash, sign] = await build(raw);

    expect(Buffer.from(serializeTransaction(solanaTransaction)).toString("base64")).toBe(raw);
    expect(recentBlockhash).toEqual(
      expect.objectContaining({
        blockhash: BLOCKHASH,
        lastValidBlockHeight: LAST_VALID_BLOCK_HEIGHT,
      }),
    );
    expect(signatureBytes(sign(SIGNATURE))).toEqual([SIGNATURE]);
  });

  it("builds the transaction when the user does not provide raw", async () => {
    const [solanaTransaction, recentBlockhash, sign] = await build(undefined);

    expect(getRecentBlockhash(solanaTransaction)).toBe(BLOCKHASH);
    expect(getRequiredSigners(solanaTransaction)).toEqual([ADDRESS]);
    expect(recentBlockhash).toEqual(
      expect.objectContaining({
        blockhash: BLOCKHASH,
        lastValidBlockHeight: LAST_VALID_BLOCK_HEIGHT,
      }),
    );
    expect(signatureBytes(sign(SIGNATURE))).toEqual([SIGNATURE]);
  });

  it("updates the blockhash of a raw transaction with another blockhash when only dummy signatures are present", async () => {
    const [solanaTransaction, , sign] = await build(
      rawTransaction(OLD_BLOCKHASH, [DUMMY_SIGNATURE]),
    );

    expect(getRecentBlockhash(solanaTransaction)).toBe(BLOCKHASH);
    expect(signatureBytes(sign(SIGNATURE))).toEqual([SIGNATURE]);
  });

  it("does not update the blockhash of a raw transaction when a valid signature is present", async () => {
    const [solanaTransaction, , sign] = await build(
      rawTransaction(OLD_BLOCKHASH, [VALID_SIGNATURE]),
    );

    expect(getRecentBlockhash(solanaTransaction)).toBe(OLD_BLOCKHASH);
    expect(signatureBytes(sign(SIGNATURE))).toEqual([SIGNATURE]);
  });

  it("does not update the blockhash of a raw transaction when dummy and valid signatures are mixed", async () => {
    const raw = rawTransaction(
      OLD_BLOCKHASH,
      [DUMMY_SIGNATURE, VALID_SIGNATURE],
      [ADDRESS, CO_SIGNER],
    );

    const [solanaTransaction, , sign] = await build(raw);

    expect(getRecentBlockhash(solanaTransaction)).toBe(OLD_BLOCKHASH);
    expect(signatureBytes(sign(SIGNATURE))).toEqual([SIGNATURE, VALID_SIGNATURE]);
  });

  it("updates the blockhash of a raw transaction when all its signatures are dummy", async () => {
    const raw = rawTransaction(
      OLD_BLOCKHASH,
      [DUMMY_SIGNATURE, DUMMY_SIGNATURE, DUMMY_SIGNATURE],
      [ADDRESS, CO_SIGNER, THIRD_SIGNER],
    );

    const [solanaTransaction] = await build(raw);

    expect(getRecentBlockhash(solanaTransaction)).toBe(BLOCKHASH);
    expect(signatureBytes(solanaTransaction)).toEqual([
      DUMMY_SIGNATURE,
      DUMMY_SIGNATURE,
      DUMMY_SIGNATURE,
    ]);
  });

  it("sets the blockhash from the signing callback when a fresher one is passed", async () => {
    const [solanaTransaction, , sign] = await build(
      rawTransaction(OLD_BLOCKHASH, [VALID_SIGNATURE]),
    );
    expect(getRecentBlockhash(solanaTransaction)).toBe(OLD_BLOCKHASH);

    const fresher: BlockhashWithExpiryBlockHeight = {
      blockhash: "BNrsuybC7PXC2KLaUB9XK9LLqcP3odbiUX13PmumJMas",
      lastValidBlockHeight: 9_999_999,
    };
    const signed = sign(SIGNATURE, fresher);

    expect(getRecentBlockhash(signed)).toBe(fresher.blockhash);
    expect(signatureBytes(signed)).toEqual([SIGNATURE]);
  });

  it("refuses to sign for an account that is not a signer of the raw transaction", async () => {
    const [, , sign] = await build(rawTransaction(BLOCKHASH, [], [CO_SIGNER]));

    expect(() => sign(SIGNATURE)).toThrow("is not required to sign this transaction");
  });

  it("refuses a raw transaction that is not decodable", async () => {
    await expect(build("dGVzdA==")).rejects.toThrow();
  });
});

describe("buildInstructions edge cases", () => {
  const ADDRESS = "Hj69wRzkrFuf1Nby4yzPEFHdsmQdMoVYjvDKZSLjZFEp";
  const BLOCKHASH = "DJRuRgQP3BeBNH8WVdF9cppBDj7pQNiVr4ZDnqupRtTC";

  it("should throw when commandDescriptor is undefined", async () => {
    const tx = {
      family: "solana",
      amount: 0,
      recipient: "",
      model: { kind: "transfer", uiState: {} },
    } as unknown as Transaction;

    await expect(
      buildVersionedTransaction(
        TEST_LOGGER,
        ADDRESS,
        tx,
        createMockChainApi(BLOCKHASH, 1),
        TEST_CONFIG,
      ),
    ).rejects.toThrow("missing command descriptor");
  });

  it("should throw when commandDescriptor has errors", async () => {
    const tx = {
      family: "solana",
      amount: 0,
      recipient: "",
      model: {
        kind: "transfer",
        uiState: {},
        commandDescriptor: {
          command: { kind: "transfer", sender: ADDRESS, recipient: ADDRESS, amount: 0 },
          fee: 0,
          warnings: {},
          errors: { amount: new Error("Amount too low") },
        },
      },
    } as unknown as Transaction;
    const logger = jest.fn();

    await expect(
      buildVersionedTransaction(logger, ADDRESS, tx, createMockChainApi(BLOCKHASH, 1), TEST_CONFIG),
    ).rejects.toThrow("can not build invalid command");

    expect(logger).toHaveBeenCalledTimes(1);
    expect(logger).toHaveBeenCalledWith(
      "solana/buildTransaction",
      "can not build invalid command",
      {
        data: { amount: "Amount too low" },
        context: { commandKind: "transfer" },
      },
    );
  });

  it("should throw for raw command kind", async () => {
    const tx = {
      family: "solana",
      amount: 0,
      recipient: "",
      model: {
        kind: "raw",
        uiState: {},
        commandDescriptor: {
          command: { kind: "raw" },
          fee: 0,
          warnings: {},
          errors: {},
        },
      },
    } as unknown as Transaction;

    await expect(
      buildVersionedTransaction(
        TEST_LOGGER,
        ADDRESS,
        tx,
        createMockChainApi(BLOCKHASH, 1),
        TEST_CONFIG,
      ),
    ).rejects.toThrow("Raw transactions should not be built with this function");
  });
});

// ---------------------------------------------------------------------------
// craftTransaction – staking intents
// ---------------------------------------------------------------------------

function stakeCreationIntent(amount: bigint, useAllAmount?: boolean): StakingTransactionIntent {
  return {
    intentType: "staking",
    type: "stake.createAccount",
    sender: TEST_ADDRESS,
    recipient: TEST_RECIPIENT,
    amount,
    useAllAmount,
    asset: { type: "native" },
  } as StakingTransactionIntent;
}

describe("craftTransaction – staking", () => {
  const mockGetLatestBlockhash = jest.fn().mockResolvedValue({
    blockhash: TEST_BLOCKHASH,
    lastValidBlockHeight: 280064048,
  }) as jest.MockedFunction<ChainAPI["getLatestBlockhash"]>;
  const mockGetFeeForMessage = jest.fn().mockResolvedValue(5000) as jest.MockedFunction<
    ChainAPI["getFeeForMessage"]
  >;

  const api = {
    getLatestBlockhash: mockGetLatestBlockhash,
    getFeeForMessage: mockGetFeeForMessage,
  } as unknown as ChainAPI;

  afterEach(() => jest.clearAllMocks());

  describe("stake.createAccount", () => {
    it("should craft a valid transaction and pass the delegation command", async () => {
      const result = await craftTransaction(api, TEST_CONFIG, {
        intentType: "staking",
        type: "stake.createAccount",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 5_000_000_000n,
        asset: { type: "native" },
      } as StakingTransactionIntent);

      expect(result.transaction).not.toBeUndefined();
      expect(result.details?.estimatedFee).toBe("5000");
      expect(mockedBuildStakeCreateAccountInstructions).toHaveBeenCalledWith(
        api,
        expect.objectContaining({
          kind: "stake.createAccount",
          fromAccAddress: TEST_ADDRESS,
          amount: 5_000_000_000,
          delegate: expect.objectContaining({ voteAccAddress: TEST_RECIPIENT }),
        }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });

    it("should subtract rent exemption from amount when useAllAmount is true", async () => {
      await craftTransaction(api, TEST_CONFIG, {
        intentType: "staking",
        type: "stake.createAccount",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 10_000_000_000n,
        useAllAmount: true,
        asset: { type: "native" },
      } as StakingTransactionIntent);

      expect(mockedBuildStakeCreateAccountInstructions).toHaveBeenCalledWith(
        api,
        expect.objectContaining({
          amount: 10_000_000_000 - 2_282_880,
        }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });

    it("should use custom fees when provided", async () => {
      const result = await craftTransaction(
        api,
        TEST_CONFIG,
        {
          intentType: "staking",
          type: "stake.createAccount",
          sender: TEST_ADDRESS,
          recipient: TEST_RECIPIENT,
          amount: 1_000_000_000n,
          asset: { type: "native" },
        } as StakingTransactionIntent,
        { value: 42000n },
      );

      expect(result.details?.estimatedFee).toBe("42000");
      expect(mockGetFeeForMessage).not.toHaveBeenCalled();
    });

    describe("the deposit of the stake account, the amount plus the rent", () => {
      const RENT = 2_282_880n;
      const LARGEST_SAFE_AMOUNT = BigInt(Number.MAX_SAFE_INTEGER) - RENT;

      it("should craft the largest deposit that a number holds exactly", async () => {
        await craftTransaction(api, TEST_CONFIG, stakeCreationIntent(LARGEST_SAFE_AMOUNT));

        expect(mockedBuildStakeCreateAccountInstructions).toHaveBeenCalledWith(
          api,
          expect.objectContaining({ amount: Number(LARGEST_SAFE_AMOUNT) }),
          DEFAULT_COMPUTE_UNIT_MARGIN,
        );
      });

      it("should craft the whole balance when it is the largest number that holds exactly", async () => {
        await craftTransaction(
          api,
          TEST_CONFIG,
          stakeCreationIntent(BigInt(Number.MAX_SAFE_INTEGER), true),
        );

        expect(mockedBuildStakeCreateAccountInstructions).toHaveBeenCalledWith(
          api,
          expect.objectContaining({ amount: Number.MAX_SAFE_INTEGER - Number(RENT) }),
          DEFAULT_COMPUTE_UNIT_MARGIN,
        );
      });

      it.each([
        ["an amount", stakeCreationIntent(LARGEST_SAFE_AMOUNT + 1n)],
        ["the whole balance", stakeCreationIntent(BigInt(Number.MAX_SAFE_INTEGER) + 1n, true)],
      ])("should throw rather than round the deposit of %s", async (_name, intent) => {
        await expect(craftTransaction(api, TEST_CONFIG, intent)).rejects.toThrow(
          "Amount exceeds safe integer range",
        );
        expect(mockedBuildStakeCreateAccountInstructions).not.toHaveBeenCalled();
      });
    });
  });

  describe("stake.delegate", () => {
    it("should craft a delegate command from the memo and the validator", async () => {
      await craftTransaction(api, TEST_CONFIG, {
        intentType: "staking",
        type: "stake.delegate",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        valAddress: TEST_RECIPIENT,
        memo: {
          type: "string",
          kind: "STAKE_ACCOUNT",
          value: "StakeAccXYZ111111111111111111111111111111111",
        },
        amount: 0n,
        asset: { type: "native" },
      } as unknown as StakingTransactionIntent);

      expect(mockedBuildStakeDelegateInstructions).toHaveBeenCalledWith(
        api,
        expect.objectContaining({
          kind: "stake.delegate",
          authorizedAccAddr: TEST_ADDRESS,
          stakeAccAddr: "StakeAccXYZ111111111111111111111111111111111",
          voteAccAddr: TEST_RECIPIENT,
        }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });

    it("should throw when the intent carries no stake account memo", async () => {
      await expect(
        craftTransaction(api, TEST_CONFIG, {
          intentType: "staking",
          type: "stake.delegate",
          sender: TEST_ADDRESS,
          recipient: TEST_RECIPIENT,
          valAddress: TEST_RECIPIENT,
          memo: { type: "none" },
          amount: 0n,
          asset: { type: "native" },
        } as unknown as StakingTransactionIntent),
      ).rejects.toThrow("stake.delegate requires a stake account address (via the memo)");
    });
  });

  describe("stake.undelegate", () => {
    it("should craft an undelegate command", async () => {
      await craftTransaction(api, TEST_CONFIG, {
        intentType: "staking",
        type: "stake.undelegate",
        sender: TEST_ADDRESS,
        recipient: "StakeAccAddr1111111111111111111111111111111",
        amount: 0n,
        asset: { type: "native" },
      } as StakingTransactionIntent);

      expect(mockedBuildStakeUndelegateInstructions).toHaveBeenCalledWith(
        api,
        expect.objectContaining({
          kind: "stake.undelegate",
          authorizedAccAddr: TEST_ADDRESS,
          stakeAccAddr: "StakeAccAddr1111111111111111111111111111111",
        }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });
  });

  describe("stake.withdraw", () => {
    it("refuses to withdraw from a stake account that has nothing withdrawable", async () => {
      jest.mocked(getStakeAccounts).mockResolvedValueOnce([
        stakeAccountFixture({
          address: "StakeAccAddr1111111111111111111111111111111",
          lamports: 2_282_880 + 1_000_000_000,
          rentExemptReserve: 2_282_880,
          activation: { state: "active", active: 1_000_000_000, activating: 0 },
        }),
      ]);

      await expect(
        craftTransaction(api, TEST_CONFIG, {
          intentType: "transaction",
          type: "stake.withdraw",
          sender: TEST_ADDRESS,
          recipient: "StakeAccAddr1111111111111111111111111111111",
          amount: 1_000n,
          asset: { type: "native" },
        } as StakingTransactionIntent),
      ).rejects.toThrow("nothing to withdraw");

      expect(mockedBuildStakeWithdrawInstructions).not.toHaveBeenCalled();
    });

    it("refuses to withdraw from a stake account the sender no longer holds", async () => {
      jest.mocked(getStakeAccounts).mockResolvedValueOnce([]);

      await expect(
        craftTransaction(api, TEST_CONFIG, {
          intentType: "transaction",
          type: "stake.withdraw",
          sender: TEST_ADDRESS,
          recipient: "StakeAccAddr1111111111111111111111111111111",
          amount: 3_000_000_000n,
          asset: { type: "native" },
        } as StakingTransactionIntent),
      ).rejects.toThrow("No stake account");

      expect(mockedBuildStakeWithdrawInstructions).not.toHaveBeenCalled();
    });

    it("empties an inactive stake account whose lamports grew since the last sync", async () => {
      jest.mocked(getStakeAccounts).mockResolvedValueOnce([
        stakeAccountFixture({
          address: "StakeAccAddr1111111111111111111111111111111",
          lamports: 24_552_851,
          rentExemptReserve: 2_282_880,
        }),
      ]);

      await craftTransaction(api, TEST_CONFIG, {
        intentType: "transaction",
        type: "stake.withdraw",
        sender: TEST_ADDRESS,
        recipient: "StakeAccAddr1111111111111111111111111111111",
        amount: 24_548_344n,
        asset: { type: "native" },
      } as StakingTransactionIntent);

      expect(mockedBuildStakeWithdrawInstructions).toHaveBeenCalledWith(
        api,
        expect.objectContaining({ amount: 24_552_851 }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });

    it("withdraws only the excess of an active stake account", async () => {
      jest.mocked(getStakeAccounts).mockResolvedValueOnce([
        stakeAccountFixture({
          address: "StakeAccAddr1111111111111111111111111111111",
          lamports: 24_552_851,
          rentExemptReserve: 2_282_880,
          activation: { state: "active", active: 20_000_000, activating: 0 },
        }),
      ]);

      await craftTransaction(api, TEST_CONFIG, {
        intentType: "transaction",
        type: "stake.withdraw",
        sender: TEST_ADDRESS,
        recipient: "StakeAccAddr1111111111111111111111111111111",
        amount: 24_552_851n,
        asset: { type: "native" },
      } as StakingTransactionIntent);

      expect(mockedBuildStakeWithdrawInstructions).toHaveBeenCalledWith(
        api,
        expect.objectContaining({ amount: 24_552_851 - 2_282_880 - 20_000_000 }),
        DEFAULT_COMPUTE_UNIT_MARGIN,
      );
    });
  });
});

// ---------------------------------------------------------------------------
// craftTransaction – token edge cases
// ---------------------------------------------------------------------------

describe("craftTransaction – token edge cases", () => {
  const mockGetLatestBlockhash = jest.fn().mockResolvedValue({
    blockhash: TEST_BLOCKHASH,
    lastValidBlockHeight: 280064048,
  }) as jest.MockedFunction<ChainAPI["getLatestBlockhash"]>;
  const mockGetFeeForMessage = jest.fn().mockResolvedValue(5000) as jest.MockedFunction<
    ChainAPI["getFeeForMessage"]
  >;

  const api = {
    getLatestBlockhash: mockGetLatestBlockhash,
    getFeeForMessage: mockGetFeeForMessage,
  } as unknown as ChainAPI;

  afterEach(() => jest.clearAllMocks());

  it("should throw when the mint account cannot be fetched", async () => {
    mockedGetMaybeTokenMint.mockResolvedValue(new Error("network failure"));

    await expect(
      craftTransaction(api, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 1000n,
        asset: { type: "spl-token", assetReference: "SomeMint11111111111111111111111111111111111" },
      }),
    ).rejects.toThrow("Cannot resolve mint account");
  });

  it("should throw when the mint account does not exist", async () => {
    mockedGetMaybeTokenMint.mockResolvedValue(undefined);

    await expect(
      craftTransaction(api, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: TEST_RECIPIENT,
        amount: 1000n,
        asset: { type: "spl-token", assetReference: "SomeMint11111111111111111111111111111111111" },
      }),
    ).rejects.toThrow("Cannot resolve mint account");
  });

  it("should send to a token account given as the recipient, without deriving one", async () => {
    const RECIPIENT_ATA = "4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T";
    mockedGetMaybeTokenMint.mockResolvedValue(
      mintOf({ decimals: 6, supply: "1000", isInitialized: true }),
    );
    mockedGetMaybeTokenAccount.mockResolvedValue({
      mint: "SomeMint11111111111111111111111111111111111",
      owner: TEST_RECIPIENT,
    });
    mockedFindAssociatedTokenAccountAddress.mockReturnValue(TEST_ADDRESS);
    mockedBuildTokenTransferInstructions.mockResolvedValue([]);

    await craftTransaction(api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: RECIPIENT_ATA,
      amount: 1000n,
      asset: { type: "spl-token", assetReference: "SomeMint11111111111111111111111111111111111" },
    });

    expect(buildTokenTransferInstructions).toHaveBeenCalledWith(
      api,
      expect.objectContaining({
        recipientDescriptor: {
          walletAddress: TEST_RECIPIENT,
          tokenAccAddress: RECIPIENT_ATA,
          shouldCreateAsAssociatedTokenAccount: false,
          userInputType: "ata",
        },
      }),
      DEFAULT_COMPUTE_UNIT_MARGIN,
    );
  });

  it("refuses a recipient token account that holds another token", async () => {
    mockedGetMaybeTokenMint.mockResolvedValue(
      mintOf({ decimals: 6, supply: "1000", isInitialized: true }),
    );
    mockedGetMaybeTokenAccount.mockResolvedValue({
      mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
      owner: TEST_RECIPIENT,
    });
    mockedBuildTokenTransferInstructions.mockResolvedValue([]);

    await expect(
      craftTransaction(api, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient: "4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T",
        amount: 1000n,
        asset: { type: "spl-token", assetReference: "SomeMint11111111111111111111111111111111111" },
      }),
    ).rejects.toBeInstanceOf(SolanaTokenAccountHoldsAnotherToken);
  });

  it("surfaces a recipient account whose data cannot be parsed", async () => {
    mockedGetMaybeTokenMint.mockResolvedValue(
      mintOf({ decimals: 6, supply: "1000", isInitialized: true }),
    );
    const recipient = "4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T";
    // Only the recipient's own account is unparseable; its derived ATA simply does not exist, so
    // without the guard the crafting would silently target that derived address instead.
    mockedGetMaybeTokenAccount.mockImplementation(async (address: string) =>
      address === recipient ? new Error("unparseable token account") : undefined,
    );
    mockedBuildTokenTransferInstructions.mockResolvedValue([]);

    await expect(
      craftTransaction(api, TEST_CONFIG, {
        intentType: "transaction",
        type: "send",
        sender: TEST_ADDRESS,
        recipient,
        amount: 1000n,
        asset: { type: "spl-token", assetReference: "SomeMint11111111111111111111111111111111111" },
      }),
    ).rejects.toThrow("unparseable token account");
  });

  it("falls back to spl-token when the mint account is not owned by Token-2022", async () => {
    mockedGetMaybeTokenMint.mockResolvedValue(
      mintOf({ decimals: 6, supply: "1000", isInitialized: true }, "some-other-program"),
    );
    mockedGetMaybeTokenAccount.mockResolvedValue(undefined);
    mockedFindAssociatedTokenAccountAddress.mockReturnValue(TEST_RECIPIENT);
    mockedBuildTokenTransferInstructions.mockResolvedValue([]);

    await craftTransaction(api, TEST_CONFIG, {
      intentType: "transaction",
      type: "send",
      sender: TEST_ADDRESS,
      recipient: TEST_RECIPIENT,
      amount: 1000n,
      asset: { type: "spl-token", assetReference: "SomeMint11111111111111111111111111111111111" },
    });

    expect(buildTokenTransferInstructions).toHaveBeenCalledWith(
      api,
      expect.objectContaining({ tokenProgram: "spl-token" }),
      DEFAULT_COMPUTE_UNIT_MARGIN,
    );
  });
});
