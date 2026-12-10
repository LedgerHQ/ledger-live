import bs58 from "bs58";
import { blockhash as toBlockhash } from "@solana/kit";
import type { DeepPartialReturn } from "@ledgerhq/coin-module-framework/test/utils";
import { findAssociatedTokenAddress, TOKEN_PROGRAM_ID } from "../../helpers/token";
import { PARSED_PROGRAMS } from "../../network/chain/program/constants";
import type { TransactionError } from "@solana/web3.js";
import { PublicKey } from "@solana/web3.js";
import type { ChainAPI } from "../../network";
import { dropMemoLengthPrefixIfAny, listOperations } from "../listOperations";
import { TEST_CONFIG } from "../../test/coinConfig";
import { randomPublicKey } from "../../test/randomPublicKey";

const TEST_ADDRESS = "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM";
const TEST_RECIPIENT = "AjmMiagw33Ad4WdPR3y2QWsDXaLxmsiSZEpMfpT1Q9uZ";
const TEST_BLOCKHASH = toBlockhash("EEbZs6DmDyDjucyYbo3LwVJU7pQYuVopYcYTSEZXskW3");

async function ataFixture(mint: string) {
  return {
    pubkey: await findAssociatedTokenAddress(
      new PublicKey(mint),
      new PublicKey(TEST_ADDRESS),
      PARSED_PROGRAMS.SPL_TOKEN,
    ),
    account: { data: { parsed: { info: { mint } } } },
  };
}
const ataAddressOf = async (mint: string) => (await ataFixture(mint)).pubkey.toBase58();
const USDC_MINT_FIXTURE = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const MANY_MINTS_FIXTURE = Array.from({ length: 20 }, () => randomPublicKey().toBase58());

describe("listOperations", () => {
  const mockGetSignaturesForAddress = jest.fn() as jest.MockedFunction<
    DeepPartialReturn<ChainAPI["getSignaturesForAddress"]>
  >;
  const mockGetParsedTransactions = jest.fn() as jest.MockedFunction<
    DeepPartialReturn<ChainAPI["getParsedTransactions"]>
  >;

  const mockGetParsedTokenAccountsByOwner = jest.fn().mockResolvedValue({ value: [] });
  const mockGetParsedToken2022AccountsByOwner = jest.fn().mockResolvedValue({ value: [] });

  const mockGetSignaturesForAddressBatch = jest.fn(
    async (requests: Array<{ address: string; opts?: unknown }>) =>
      Promise.all(
        requests.map(({ address, opts }) => mockGetSignaturesForAddress(address, opts as never)),
      ),
  );

  const api = {
    getSignaturesForAddress: mockGetSignaturesForAddress,
    getSignaturesForAddressBatch: mockGetSignaturesForAddressBatch,
    getParsedTransactions: mockGetParsedTransactions,
    getParsedTokenAccountsByOwner: mockGetParsedTokenAccountsByOwner,
    getParsedToken2022AccountsByOwner: mockGetParsedToken2022AccountsByOwner,
  } as unknown as ChainAPI;

  afterEach(() => {
    jest.clearAllMocks();
    mockGetParsedTokenAccountsByOwner.mockResolvedValue({ value: [] });
    mockGetParsedToken2022AccountsByOwner.mockResolvedValue({ value: [] });
  });

  describe("signature sources", () => {
    const token2022Ata = async () => ({
      pubkey: await findAssociatedTokenAddress(
        new PublicKey(USDC_MINT_FIXTURE),
        new PublicKey(TEST_ADDRESS),
        PARSED_PROGRAMS.SPL_TOKEN_2022,
      ),
      account: { data: { parsed: { info: { mint: USDC_MINT_FIXTURE } } } },
    });

    it("skips the Token-2022 accounts when Token-2022 is disabled, as getBalance does", async () => {
      mockGetSignaturesForAddress.mockResolvedValue([]);
      mockGetParsedToken2022AccountsByOwner.mockResolvedValue({ value: [await token2022Ata()] });

      await listOperations(api, { ...TEST_CONFIG, token2022Enabled: false }, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(mockGetParsedTokenAccountsByOwner).toHaveBeenCalledTimes(1);
      expect(mockGetParsedToken2022AccountsByOwner).not.toHaveBeenCalled();
      expect(mockGetSignaturesForAddress.mock.calls.map(([source]) => source)).toEqual([
        TEST_ADDRESS,
      ]);
    });

    it("walks the Token-2022 associated accounts when Token-2022 is enabled", async () => {
      mockGetSignaturesForAddress.mockResolvedValue([]);
      mockGetParsedToken2022AccountsByOwner.mockResolvedValue({ value: [await token2022Ata()] });

      await listOperations(api, { ...TEST_CONFIG, token2022Enabled: true }, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(mockGetParsedToken2022AccountsByOwner).toHaveBeenCalledTimes(1);
      expect(mockGetSignaturesForAddress.mock.calls.map(([source]) => source)).toEqual([
        TEST_ADDRESS,
        (await token2022Ata()).pubkey.toBase58(),
      ]);
    });
  });

  describe("token account read slot", () => {
    const encode = (payload: unknown) =>
      Buffer.from(JSON.stringify(payload), "utf8").toString("base64");
    const decode = (cursor: string | undefined) =>
      JSON.parse(Buffer.from(cursor as string, "base64").toString("utf8"));

    it("leaves the signatures above the token account read to the next sync", async () => {
      mockGetParsedTokenAccountsByOwner.mockResolvedValue({ context: { slot: 100n }, value: [] });
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "newer", slot: 120n, blockTime: 1700000000n, err: null },
        { signature: "older", slot: 90n, blockTime: 1700000000n, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([]);

      await listOperations(api, { ...TEST_CONFIG, token2022Enabled: false }, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(mockGetParsedTransactions.mock.calls).toEqual([[["older"]]]);
    });

    it("caps at the older of the two token program reads", async () => {
      mockGetParsedTokenAccountsByOwner.mockResolvedValue({ context: { slot: 100n }, value: [] });
      mockGetParsedToken2022AccountsByOwner.mockResolvedValue({
        context: { slot: 95n },
        value: [],
      });
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "between", slot: 98n, blockTime: 1700000000n, err: null },
        { signature: "older", slot: 90n, blockTime: 1700000000n, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([]);

      await listOperations(api, { ...TEST_CONFIG, token2022Enabled: true }, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(mockGetParsedTransactions.mock.calls).toEqual([[["older"]]]);
    });

    it("does not cap when a token account read reports no slot", async () => {
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "newer", slot: 120n, blockTime: 1700000000n, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([]);

      await listOperations(api, TEST_CONFIG, TEST_ADDRESS, { minHeight: 0, order: "desc" });

      expect(mockGetParsedTransactions.mock.calls).toEqual([[["newer"]]]);
    });

    it("keeps the cap of a capped cursor on the next page, without reading the token accounts", async () => {
      mockGetSignaturesForAddress.mockImplementation(async (_source, options) =>
        options?.before === "prev"
          ? [
              { signature: "newer", slot: 120n, blockTime: 1700000000n, err: null },
              { signature: "older", slot: 90n, blockTime: 1700000000n, err: null },
            ]
          : [],
      );
      mockGetParsedTransactions.mockResolvedValue([]);

      await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
        cursor: encode({ v: 2, sources: { [TEST_ADDRESS]: "prev" }, maxSlot: 100 }),
      });

      expect(mockGetParsedTokenAccountsByOwner).not.toHaveBeenCalled();
      expect(mockGetParsedTransactions.mock.calls).toEqual([[["older"]]]);
    });

    it("writes the cap back into the next cursor", async () => {
      // A page that moves no cursor returns it as is: here, through the capped shape.
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "prev", slot: 90n, blockTime: null, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
        limit: 1,
        cursor: encode({ v: 2, sources: { [TEST_ADDRESS]: "prev" }, maxSlot: 100 }),
      });

      expect(decode(result.next)).toEqual({
        v: 2,
        sources: { [TEST_ADDRESS]: "prev" },
        maxSlot: 100,
      });
    });

    it("reads a plain source map cursor, from before the cap, without a cap", async () => {
      mockGetSignaturesForAddress.mockImplementation(async (_source, options) =>
        options?.before === "prev"
          ? [{ signature: "newer", slot: 10_000n, blockTime: 1700000000n, err: null }]
          : [],
      );
      mockGetParsedTransactions.mockResolvedValue([]);

      await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
        cursor: encode({ [TEST_ADDRESS]: "prev" }),
      });

      expect(mockGetParsedTokenAccountsByOwner).not.toHaveBeenCalled();
      expect(mockGetParsedTransactions.mock.calls).toEqual([[["newer"]]]);
    });

    it("reads a bare owner signature cursor, and caps from a new token account read", async () => {
      mockGetParsedTokenAccountsByOwner.mockResolvedValue({ context: { slot: 100n }, value: [] });
      mockGetSignaturesForAddress.mockImplementation(async (_source, options) =>
        options?.before === "bareSig"
          ? [
              { signature: "newer", slot: 120n, blockTime: 1700000000n, err: null },
              { signature: "older", slot: 90n, blockTime: 1700000000n, err: null },
            ]
          : [],
      );
      mockGetParsedTransactions.mockResolvedValue([]);

      await listOperations(api, { ...TEST_CONFIG, token2022Enabled: false }, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
        cursor: "bareSig",
      });

      expect(mockGetParsedTokenAccountsByOwner).toHaveBeenCalledTimes(1);
      expect(mockGetParsedTransactions.mock.calls).toEqual([[["older"]]]);
    });
  });

  it("should return empty list when no signatures found", async () => {
    mockGetSignaturesForAddress.mockResolvedValue([]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toEqual([]);
    expect(result.next).toBeUndefined();
  });

  it("keeps a native operation whose signature the owner and an ATA both report, whatever the source order", async () => {
    const ata = await ataAddressOf(USDC_MINT_FIXTURE);
    // The cursor decides the order the sources are asked in; put the ATA first.
    const cursor = Buffer.from(
      JSON.stringify({ [ata]: "ataSig", [TEST_ADDRESS]: "ownerSig" }),
      "utf8",
    ).toString("base64");
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "shared", slot: 100n, blockTime: 1700000000n, err: null },
    ]);
    mockGetParsedTransactions.mockResolvedValue([
      {
        slot: 100n,
        transaction: {
          signatures: ["shared"],
          message: {
            accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
            instructions: [],
          },
        },
        meta: { fee: 5000n, preBalances: [1_000_000n], postBalances: [994_000n], err: null },
      },
    ] as never);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
      cursor,
    } as never);

    expect(result.items.map(op => op.type)).toContain("OUT");
  });

  it("does not fetch a transaction already below minHeight", async () => {
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "old", slot: 50n, blockTime: 1700000000n, err: null },
    ]);
    mockGetParsedTransactions.mockResolvedValue([]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 100,
      order: "desc",
    });

    expect(result.items).toEqual([]);
    expect(mockGetParsedTransactions).not.toHaveBeenCalled();
  });

  it("keeps the cursor of a source whose page came back empty while another progressed", async () => {
    const ata = await ataAddressOf(USDC_MINT_FIXTURE);
    const cursor = Buffer.from(
      JSON.stringify({ [TEST_ADDRESS]: "ownerSig", [ata]: "ataSig" }),
      "utf8",
    ).toString("base64");
    mockGetSignaturesForAddress.mockImplementation(async address =>
      address === TEST_ADDRESS
        ? [{ signature: "sig1", slot: 100n, blockTime: null, err: null }]
        : [],
    );
    mockGetParsedTransactions.mockResolvedValue([]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
      cursor,
    } as never);

    expect(JSON.parse(Buffer.from(result.next as string, "base64").toString("utf8"))).toEqual({
      [TEST_ADDRESS]: "sig1",
      [ata]: "ataSig",
    });
  });

  it("names every account the transaction credited", async () => {
    const second = "4iWtrn54zi89sHQv6xHyYwDsrPJvqcSKRJGBLrbErCsx";
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 100n, blockTime: 1700000000n, err: null },
    ]);
    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [
              { pubkey: new PublicKey(TEST_ADDRESS) },
              { pubkey: new PublicKey(TEST_RECIPIENT) },
              { pubkey: new PublicKey(second) },
            ],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: {
          fee: 5000n,
          preBalances: [1_000_000_000n, 0n, 0n],
          postBalances: [799_995_000n, 100_000_000n, 100_000_000n],
        },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items[0]).toMatchObject({
      type: "OUT",
      senders: [TEST_ADDRESS],
      recipients: [TEST_RECIPIENT, second],
    });
  });

  describe("account operations beyond transfers", () => {
    function singleInstruction(program: string, type: string) {
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime: 1700000000n, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        {
          transaction: {
            signatures: ["sig1"],
            message: {
              accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
              recentBlockhash: TEST_BLOCKHASH,
              instructions: [{ program, parsed: { type, info: {} } }],
            },
          },
          meta: { fee: 5000n, preBalances: [1_000_000_000n], postBalances: [999_995_000n] },
        },
      ]);
    }

    it.each([
      ["spl-associated-token-account", "create", "OPT_OUT"],
      ["spl-associated-token-account", "createIdempotent", "OPT_OUT"],
      ["spl-token", "closeAccount", "OPT_OUT"],
      ["spl-token", "freezeAccount", "FREEZE"],
      ["spl-token", "thawAccount", "UNFREEZE"],
      ["spl-token-2022", "thawAccount", "UNFREEZE"],
    ])("types a lone %s/%s instruction as %s", async (program, type, expected) => {
      singleInstruction(program, type);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items[0]).toMatchObject({ type: expected, value: 5000n });
    });

    it("leaves a transfer alone", async () => {
      singleInstruction("system", "transfer");

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items[0]).toMatchObject({ type: "FEES" });
    });

    it("types a stake split as the fee it costs the owner, as its optimistic operation does", async () => {
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime: 1700000000n, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        {
          transaction: {
            signatures: ["sig1"],
            message: {
              accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
              recentBlockhash: TEST_BLOCKHASH,
              // What `buildStakeSplitInstructions` crafts; the RPC leaves compute budget unparsed.
              instructions: [
                { programId: new PublicKey("ComputeBudget111111111111111111111111111111") },
                { program: "system", parsed: { type: "allocateWithSeed", info: {} } },
                { program: "stake", parsed: { type: "split", info: {} } },
              ],
            },
          },
          meta: { fee: 5000n, preBalances: [1_000_000_000n], postBalances: [999_995_000n] },
        },
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items[0]).toMatchObject({ type: "FEES", value: 0n });
    });

    it("ignores a memo when counting instructions", async () => {
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime: 1700000000n, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        {
          transaction: {
            signatures: ["sig1"],
            message: {
              accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
              recentBlockhash: TEST_BLOCKHASH,
              instructions: [
                { program: "spl-token", parsed: { type: "freezeAccount", info: {} } },
                { program: "spl-memo", parsed: { type: "memo", info: {} } },
              ],
            },
          },
          meta: { fee: 5000n, preBalances: [1_000_000_000n], postBalances: [999_995_000n] },
        },
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items[0]).toMatchObject({ type: "FREEZE" });
    });
  });

  it("should return OUT operations from parsed transactions", async () => {
    const blockTime = 1700000000;
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 100n, blockTime, err: null },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [
              { pubkey: new PublicKey(TEST_ADDRESS) },
              { pubkey: new PublicKey(TEST_RECIPIENT) },
            ],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: {
          fee: 5000n,
          preBalances: [1_000_000_000n, 0n],
          postBalances: [899_995_000n, 100_000_000n],
        },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toEqual({
      id: `${TEST_ADDRESS}-sig1-OUT-0`,
      type: "OUT",
      value: 100_000_000n,
      asset: { type: "native" },
      senders: [TEST_ADDRESS],
      recipients: [TEST_RECIPIENT],
      tx: {
        hash: "sig1",
        block: {
          height: 100,
          hash: "",
          time: new Date(blockTime * 1000),
        },
        fees: 5000n,
        feesAsset: { type: "native" },
        feesPayer: TEST_ADDRESS,
        date: new Date(blockTime * 1000),
        failed: false,
      },
    });
  });

  it("should detect IN operations", async () => {
    const blockTime = 1700000000;
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 100n, blockTime, err: null },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [
              { pubkey: new PublicKey(TEST_RECIPIENT) },
              { pubkey: new PublicKey(TEST_ADDRESS) },
            ],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: {
          fee: 5000n,
          preBalances: [1_000_000_000n, 0n],
          postBalances: [899_995_000n, 100_000_000n],
        },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].type).toBe("IN");
    expect(result.items[0].value).toBe(BigInt(100_000_000));
    expect(result.items[0].senders).toEqual([TEST_RECIPIENT]);
    expect(result.items[0].recipients).toEqual([TEST_ADDRESS]);
  });

  it("finds an incoming token transfer through the token account's own history", async () => {
    const blockTime = 1700000000;
    const mint = USDC_MINT_FIXTURE;
    const ata = await ataAddressOf(mint);

    mockGetParsedTokenAccountsByOwner.mockResolvedValue({ value: [await ataFixture(mint)] });
    mockGetSignaturesForAddress.mockImplementation(async (source: string) =>
      source === ata ? [{ signature: "sig-ata", slot: 100n, blockTime, err: null }] : [],
    );

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig-ata"],
          message: {
            accountKeys: [
              { pubkey: new PublicKey(TEST_RECIPIENT) },
              { pubkey: new PublicKey(ata) },
            ],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: {
          fee: 5000n,
          preBalances: [1_000_000_000n, 2_039_280n],
          postBalances: [999_995_000n, 2_039_280n],
          preTokenBalances: [
            {
              accountIndex: 1,
              mint,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID.toBase58(),
              uiTokenAmount: { amount: "0" },
            },
          ],
          postTokenBalances: [
            {
              accountIndex: 1,
              mint,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID.toBase58(),
              uiTokenAmount: { amount: "500" },
            },
          ],
        },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].type).toBe("IN");
    expect(result.items[0].value).toBe(500n);
  });

  it("emits a transaction reaching both streams only once", async () => {
    const blockTime = 1700000000;
    const ata = await ataAddressOf(USDC_MINT_FIXTURE);

    mockGetParsedTokenAccountsByOwner.mockResolvedValue({
      value: [await ataFixture(USDC_MINT_FIXTURE)],
    });
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 100n, blockTime, err: null },
    ]);
    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }, { pubkey: new PublicKey(ata) }],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: { fee: 5000n, preBalances: [1_000_000n, 0n], postBalances: [995_000n, 0n] },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
  });

  it("should detect FEES operations when fee payer has zero net change", async () => {
    const blockTime = 1700000000;
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 100n, blockTime, err: null },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: {
          fee: 5000n,
          preBalances: [1_000_000_000n],
          postBalances: [999_995_000n],
        },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({ type: "FEES", value: 0n });
  });

  it("should pass cursor as before parameter", async () => {
    mockGetSignaturesForAddress.mockResolvedValue([]);

    await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      cursor: "prev-sig-hash",
      order: "desc",
    });

    expect(mockGetSignaturesForAddress).toHaveBeenCalledWith(TEST_ADDRESS, {
      limit: 100,
      before: "prev-sig-hash",
    });
  });

  it("should set next cursor when result count equals limit", async () => {
    const blockTime = 1700000000;
    const sigs = Array.from({ length: 100 }, (_, i) => ({
      signature: `sig-${i}`,
      slot: BigInt(200 - i),
      blockTime,
      err: null,
    }));
    mockGetSignaturesForAddress.mockResolvedValue(sigs);

    const txs = sigs.map(sig => ({
      transaction: {
        signatures: [sig.signature],
        message: {
          accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
          recentBlockhash: TEST_BLOCKHASH,
          instructions: [],
        },
      },
      meta: { fee: 5000n, preBalances: [1000000n], postBalances: [995000n] },
    }));
    mockGetParsedTransactions.mockResolvedValue(txs);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    mockGetSignaturesForAddress.mockClear();
    await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
      cursor: result.next,
    });
    expect(mockGetSignaturesForAddress).toHaveBeenCalledWith(
      TEST_ADDRESS,
      expect.objectContaining({ before: "sig-99" }),
    );
  });

  it("discovers the signature streams once, not on every page", async () => {
    const blockTime = 1700000000;
    const sigs = Array.from({ length: 100 }, (_, i) => ({
      signature: `sig-${i}`,
      slot: BigInt(200 - i),
      blockTime,
      err: null,
    }));
    mockGetSignaturesForAddress.mockResolvedValue(sigs);
    mockGetParsedTransactions.mockResolvedValue(sigs.map(() => null));

    const first = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });
    expect(mockGetParsedTokenAccountsByOwner).toHaveBeenCalledTimes(1);

    await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
      cursor: first.next,
    });

    expect(mockGetParsedTokenAccountsByOwner).toHaveBeenCalledTimes(1);
  });

  it("should not set next cursor when result count is less than limit", async () => {
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 100n, blockTime: 1700000000n, err: null },
    ]);
    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: { fee: 5000n, preBalances: [1000000n], postBalances: [995000n] },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.next).toBeUndefined();
  });

  it("should filter by minHeight", async () => {
    const blockTime = 1700000000;
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig-low", slot: 50n, blockTime, err: null },
      { signature: "sig-high", slot: 200n, blockTime, err: null },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig-low"],
          message: {
            accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: { fee: 5000n, preBalances: [1000000n], postBalances: [995000n] },
      },
      {
        transaction: {
          signatures: ["sig-high"],
          message: {
            accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: { fee: 5000n, preBalances: [1000000n], postBalances: [995000n] },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 100,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].tx.block.height).toBe(200);
  });

  it("should not set next cursor when all items are filtered by minHeight", async () => {
    const blockTime = 1700000000;
    const sigs = Array.from({ length: 100 }, (_, i) => ({
      signature: `sig-${i}`,
      slot: BigInt(10 + i),
      blockTime,
      err: null,
    }));
    mockGetSignaturesForAddress.mockResolvedValue(sigs);

    const txs = sigs.map(sig => ({
      transaction: {
        signatures: [sig.signature],
        message: {
          accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
          recentBlockhash: TEST_BLOCKHASH,
          instructions: [],
        },
      },
      meta: { fee: 5000n, preBalances: [1000000n], postBalances: [995000n] },
    }));
    mockGetParsedTransactions.mockResolvedValue(txs);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 99999,
      order: "desc",
    });

    expect(result.items).toHaveLength(0);
    expect(result.next).toBeUndefined();
  });

  it("should mark failed transactions", async () => {
    const blockTime = 1700000000;
    mockGetSignaturesForAddress.mockResolvedValue([
      {
        signature: "sig1",
        slot: 100n,
        blockTime,
        err: { InstructionError: [0, { Custom: 1 }] },
      },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: { fee: 5000n, preBalances: [1000000n], postBalances: [995000n] },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].tx.failed).toBe(true);
  });

  it("should skip transactions with null meta", async () => {
    const blockTime = 1700000000;
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 101n, blockTime, err: null },
      { signature: "sig2", slot: 100n, blockTime, err: null },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      null,
      {
        transaction: {
          signatures: ["sig2"],
          message: {
            accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: { fee: 5000n, preBalances: [1000000n], postBalances: [995000n] },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].tx.hash).toBe("sig2");
  });

  describe("a transaction that changes nothing the address holds", () => {
    const blockTime = 1700000000;
    const SPAMMER = "9ZNTfG4NyQgxy2SWjSiQoUyBPEvXT2xo7fKc5hPYYJ7b";
    const TOKEN_PROGRAM_ID_STR = TOKEN_PROGRAM_ID.toBase58();

    // A transfer reaching the owner's USDC account only, the owner absent from the account keys:
    // the shape of a 0-token address-poisoning transfer, or of a failed one.
    async function transferToOwnerAta(amountAfter: string, err: TransactionError | null = null) {
      const ata = await ataAddressOf(USDC_MINT_FIXTURE);
      mockGetParsedTokenAccountsByOwner.mockResolvedValue({
        value: [await ataFixture(USDC_MINT_FIXTURE)],
      });
      mockGetSignaturesForAddress.mockImplementation(async address =>
        address === ata ? [{ signature: "spam1", slot: 100n, blockTime, err }] : [],
      );
      const usdcBalance = (amount: string) => ({
        accountIndex: 1,
        mint: USDC_MINT_FIXTURE,
        owner: TEST_ADDRESS,
        programId: TOKEN_PROGRAM_ID_STR,
        uiTokenAmount: { amount },
      });
      mockGetParsedTransactions.mockResolvedValue([
        {
          transaction: {
            signatures: ["spam1"],
            message: {
              accountKeys: [{ pubkey: new PublicKey(SPAMMER) }, { pubkey: new PublicKey(ata) }],
              recentBlockhash: TEST_BLOCKHASH,
              instructions: [],
            },
          },
          meta: {
            fee: 5000n,
            err,
            preBalances: [1_000_000n, 2_039_280n],
            postBalances: [995_000n, 2_039_280n],
            preTokenBalances: [usdcBalance("1000")],
            postTokenBalances: [usdcBalance(amountAfter)],
          },
        },
      ]);
    }

    it.each<[string, string, TransactionError | null]>([
      ["a transfer of 0 tokens", "1000", null],
      ["a failed transfer", "1000", { InstructionError: [0, { Custom: 1 }] }],
    ])(
      "records %s as a hidden NONE row, so a caller resuming from its newest row does not fetch it again",
      async (_, amountAfter, err) => {
        await transferToOwnerAta(amountAfter, err);

        const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
          minHeight: 0,
          order: "desc",
        });

        expect(result.items).toEqual([
          expect.objectContaining({
            type: "NONE",
            value: 0n,
            asset: { type: "native" },
            senders: [],
            recipients: [],
            tx: expect.objectContaining({
              hash: "spam1",
              block: expect.objectContaining({ height: 100 }),
              failed: err !== null,
            }),
          }),
        ]);
      },
    );

    it("adds no NONE row next to a real change", async () => {
      await transferToOwnerAta("1500");

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items).toEqual([
        expect.objectContaining({ type: "IN", value: 500n, asset: expect.anything() }),
      ]);
      expect(result.items[0].asset.type).not.toBe("native");
    });

    it("keeps the resume point moving: the next walk from above it fetches nothing", async () => {
      await transferToOwnerAta("1000");
      const first = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });
      const newestHeight = Math.max(...first.items.map(op => op.tx.block.height));
      mockGetParsedTransactions.mockClear();

      const second = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: newestHeight + 1,
        order: "desc",
      });

      expect(second.items).toEqual([]);
      expect(mockGetParsedTransactions).not.toHaveBeenCalled();
    });
  });

  it("should detect NONE type for non-fee-payer with zero balance delta", async () => {
    const blockTime = 1700000000;
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 100n, blockTime, err: null },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [
              { pubkey: new PublicKey(TEST_RECIPIENT) },
              { pubkey: new PublicKey(TEST_ADDRESS) },
            ],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: {
          fee: 5000n,
          preBalances: [1_000_000_000n, 500_000n],
          postBalances: [999_995_000n, 500_000n],
        },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].type).toBe("NONE");

    expect(result.items[0].value).toBe(0n);
  });

  it("should detect IN operation when fee payer receives funds (deltaWithoutFee > 0)", async () => {
    const blockTime = 1700000000;
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 100n, blockTime, err: null },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [
              { pubkey: new PublicKey(TEST_ADDRESS) },
              { pubkey: new PublicKey(TEST_RECIPIENT) },
            ],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: {
          fee: 5000n,
          preBalances: [500_000_000n, 600_000_000n],
          postBalances: [699_995_000n, 400_000_000n],
        },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].type).toBe("IN");
    expect(result.items[0].value).toBe(200_000_000n);
    expect(result.items[0].recipients).toEqual([TEST_ADDRESS]);
  });

  it("should detect OUT operation for non-fee-payer with negative balance delta", async () => {
    const blockTime = 1700000000;
    const THIRD_ADDRESS = "9ZNTfG4NyQgxy2SWjSiQoUyBPEvXT2xo7fKc5hPYYJ7b";
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 100n, blockTime, err: null },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [
              { pubkey: new PublicKey(THIRD_ADDRESS) },
              { pubkey: new PublicKey(TEST_ADDRESS) },
            ],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: {
          fee: 5000n,
          preBalances: [500_000_000n, 300_000_000n],
          postBalances: [699_995_000n, 100_000_000n],
        },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].type).toBe("OUT");
    expect(result.items[0].value).toBe(200_000_000n);
    expect(result.items[0].senders).toEqual([TEST_ADDRESS]);
  });

  it("should handle no counterparty when all other accounts have zero balance delta", async () => {
    const blockTime = 1700000000;
    const OTHER = "9ZNTfG4NyQgxy2SWjSiQoUyBPEvXT2xo7fKc5hPYYJ7b";
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 100n, blockTime, err: null },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [
              { pubkey: new PublicKey(TEST_ADDRESS) },
              { pubkey: new PublicKey(OTHER) },
            ],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: {
          fee: 5000n,
          preBalances: [1_000_000_000n, 500_000n],
          postBalances: [899_995_000n, 500_000n],
        },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].type).toBe("OUT");
    expect(result.items[0].senders).toEqual([TEST_ADDRESS]);
    expect(result.items[0].recipients).toEqual([]);
  });

  it("should skip transactions with null blockTime", async () => {
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 100n, blockTime: null, err: null },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: { fee: 5000n, preBalances: [1000000n], postBalances: [995000n] },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(0);
  });

  it("should propagate errors from getSignaturesForAddress", async () => {
    mockGetSignaturesForAddress.mockRejectedValue(new Error("RPC error"));

    await expect(
      listOperations(api, TEST_CONFIG, TEST_ADDRESS, { minHeight: 0, order: "desc" }),
    ).rejects.toThrow("RPC error");
  });

  it("should match each signature with its own transaction when the RPC batch is reordered", async () => {
    const blockTime = 1700000000;
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 101n, blockTime, err: null },
      { signature: "sig2", slot: 100n, blockTime, err: null },
    ]);

    const txSig1 = {
      transaction: {
        signatures: ["sig1"],
        message: {
          accountKeys: [
            { pubkey: new PublicKey(TEST_ADDRESS) },
            { pubkey: new PublicKey(TEST_RECIPIENT) },
          ],
          recentBlockhash: TEST_BLOCKHASH,
          instructions: [],
        },
      },
      meta: {
        fee: 5000n,
        preBalances: [1_000_000_000n, 0n],
        postBalances: [899_995_000n, 100_000_000n],
      },
    };
    const txSig2 = {
      transaction: {
        signatures: ["sig2"],
        message: {
          accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
          recentBlockhash: TEST_BLOCKHASH,
          instructions: [],
        },
      },
      meta: {
        fee: 5000n,
        preBalances: [1_000_000_000n],
        postBalances: [1_672_400_000n],
      },
    };

    // JSON-RPC batch responses are not order-guaranteed: return them swapped.
    mockGetParsedTransactions.mockResolvedValue([txSig2, txSig1]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toMatchObject({
      tx: expect.objectContaining({ hash: "sig1" }),
      type: "OUT",
      value: 100_000_000n,
    });
    expect(result.items[1]).toMatchObject({
      tx: expect.objectContaining({ hash: "sig2" }),
      type: "IN",
      value: 672_405_000n,
    });
  });

  it("should skip signatures missing from the parsed transactions batch", async () => {
    const blockTime = 1700000000;
    mockGetSignaturesForAddress.mockResolvedValue([
      { signature: "sig1", slot: 101n, blockTime, err: null },
      { signature: "sig2", slot: 100n, blockTime, err: null },
    ]);

    mockGetParsedTransactions.mockResolvedValue([
      {
        transaction: {
          signatures: ["sig2"],
          message: {
            accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: { fee: 5000n, preBalances: [1_000_000n], postBalances: [995_000n] },
      },
    ]);

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].tx.hash).toBe("sig2");
  });

  it("should keep the cursor when a full page yields no operation", async () => {
    const blockTime = 1700000000;
    const sigs = Array.from({ length: 100 }, (_, i) => ({
      signature: `sig-${i}`,
      slot: BigInt(200 - i),
      blockTime,
      err: null,
    }));
    mockGetSignaturesForAddress.mockResolvedValue(sigs);
    mockGetParsedTransactions.mockResolvedValue(sigs.map(() => null));

    const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
    });

    expect(result.items).toEqual([]);
    mockGetSignaturesForAddress.mockClear();
    await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
      minHeight: 0,
      order: "desc",
      cursor: result.next,
    });
    expect(mockGetSignaturesForAddress).toHaveBeenCalledWith(
      TEST_ADDRESS,
      expect.objectContaining({ before: "sig-99" }),
    );
  });

  it("should throw when order is asc", async () => {
    await expect(
      listOperations(api, TEST_CONFIG, TEST_ADDRESS, { minHeight: 0, order: "asc" }),
    ).rejects.toThrow("ascending order is not supported");
  });

  describe("staking operations", () => {
    const VOTE_ACCOUNT = "EvnRmnMrd69kFdbLMxWkTn1icZ7DCceRhvmb2SJXqDo4";
    const STAKE_ACCOUNT = "9ZNTfG4NyQgxy2SWjSiQoUyBPEvXT2xo7fKc5hPYYJ7b";

    function makeParsedIx(program: string, type: string, info?: Record<string, unknown>) {
      return { program, parsed: { type, info } };
    }

    function makeStakingTx(
      instructions: object[],
      {
        preBalance = 10_000_000_000n,
        postBalance = 7_000_000_000n,
        fee = 5000n,
        signature = "sig1",
      } = {},
    ) {
      return {
        transaction: {
          signatures: [signature],
          message: {
            accountKeys: [{ pubkey: new PublicKey(TEST_ADDRESS) }],
            recentBlockhash: TEST_BLOCKHASH,
            instructions,
          },
        },
        meta: {
          fee,
          preBalances: [preBalance],
          postBalances: [postBalance],
        },
      };
    }

    it("should detect DELEGATE via create+delegate (3 instructions)", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig-delegate-create", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeStakingTx(
          [
            makeParsedIx("system", "createAccountWithSeed"),
            makeParsedIx("stake", "initialize"),
            makeParsedIx("stake", "delegate", { voteAccount: VOTE_ACCOUNT }),
          ],
          { signature: "sig-delegate-create" },
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items).toHaveLength(1);
      const op = result.items[0];
      expect(op.type).toBe("DELEGATE");
      expect(op.value).toBe(0n);
      expect(op.details).toEqual({
        stake: { address: VOTE_ACCOUNT, amount: 3_000_000_000n },
      });
    });

    describe("stake instructions the node returns unparsed", () => {
      const STAKE_PROGRAM = "Stake11111111111111111111111111111111111111";

      function makeRawStakeIx(discriminator: number, accounts: string[]) {
        return {
          programId: new PublicKey(STAKE_PROGRAM),
          accounts: accounts.map(account => new PublicKey(account)),
          data: bs58.encode(Uint8Array.of(discriminator, 0, 0, 0)),
        };
      }

      it("detects DELEGATE from a create, initialize and delegate without the sysvar accounts", async () => {
        mockGetSignaturesForAddress.mockResolvedValue([
          { signature: "sig-raw-create", slot: 100n, blockTime: 1700000000, err: null },
        ]);
        mockGetParsedTransactions.mockResolvedValue([
          makeStakingTx(
            [
              makeParsedIx("system", "createAccountWithSeed"),
              makeRawStakeIx(0, [STAKE_ACCOUNT]),
              makeRawStakeIx(2, [STAKE_ACCOUNT, VOTE_ACCOUNT, TEST_ADDRESS]),
            ],
            { signature: "sig-raw-create" },
          ),
        ]);

        const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
          minHeight: 0,
          order: "desc",
        });

        expect(result.items[0]).toMatchObject({
          type: "DELEGATE",
          details: { stake: { address: VOTE_ACCOUNT, amount: 3_000_000_000n } },
        });
      });

      it("detects UNDELEGATE from a deactivate without the clock account", async () => {
        mockGetSignaturesForAddress.mockResolvedValue([
          { signature: "sig-raw-deactivate", slot: 100n, blockTime: 1700000000, err: null },
        ]);
        mockGetParsedTransactions.mockResolvedValue([
          makeStakingTx([makeRawStakeIx(5, [STAKE_ACCOUNT, TEST_ADDRESS])], {
            signature: "sig-raw-deactivate",
          }),
        ]);

        const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
          minHeight: 0,
          order: "desc",
        });

        expect(result.items[0].type).toBe("UNDELEGATE");
      });

      it("keeps a raw withdraw amount above 2^53 exact", async () => {
        const data = new Uint8Array(12);
        const view = new DataView(data.buffer);
        view.setUint32(0, 4, true);
        view.setBigUint64(4, 9007199254740993n, true);
        mockGetSignaturesForAddress.mockResolvedValue([
          { signature: "sig-raw-big-withdraw", slot: 100n, blockTime: 1700000000, err: null },
        ]);
        mockGetParsedTransactions.mockResolvedValue([
          makeStakingTx(
            [
              {
                programId: new PublicKey(STAKE_PROGRAM),
                accounts: [new PublicKey(STAKE_ACCOUNT), new PublicKey(TEST_ADDRESS)],
                data: bs58.encode(data),
              },
            ],
            { signature: "sig-raw-big-withdraw" },
          ),
        ]);

        const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
          minHeight: 0,
          order: "desc",
        });

        expect(result.items[0]).toMatchObject({
          type: "WITHDRAW_UNBONDED",
          details: { stake: { address: STAKE_ACCOUNT, amount: 9007199254740993n } },
        });
      });

      it("ignores a withdraw whose data is too short to hold its amount", async () => {
        mockGetSignaturesForAddress.mockResolvedValue([
          { signature: "sig-raw-short-withdraw", slot: 100n, blockTime: 1700000000, err: null },
        ]);
        mockGetParsedTransactions.mockResolvedValue([
          makeStakingTx([makeRawStakeIx(4, [STAKE_ACCOUNT, TEST_ADDRESS])], {
            signature: "sig-raw-short-withdraw",
          }),
        ]);

        const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
          minHeight: 0,
          order: "desc",
        });

        expect(result.items).toHaveLength(1);
      });

      it("ignores a stake instruction it does not know", async () => {
        mockGetSignaturesForAddress.mockResolvedValue([
          { signature: "sig-raw-other", slot: 100n, blockTime: 1700000000, err: null },
        ]);
        mockGetParsedTransactions.mockResolvedValue([
          makeStakingTx([makeRawStakeIx(3, [STAKE_ACCOUNT, TEST_ADDRESS])], {
            signature: "sig-raw-other",
          }),
        ]);

        const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
          minHeight: 0,
          order: "desc",
        });

        expect(result.items[0].type).not.toBe("UNDELEGATE");
      });
    });

    it("should detect DELEGATE via standalone delegate (1 instruction)", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig-delegate-solo", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeStakingTx([makeParsedIx("stake", "delegate", { voteAccount: VOTE_ACCOUNT })], {
          signature: "sig-delegate-solo",
          preBalance: 5_000_000_000n,
          postBalance: 4_999_995_000n,
        }),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items).toHaveLength(1);
      const op = result.items[0];
      expect(op.type).toBe("DELEGATE");
      expect(op.value).toBe(0n);
      expect(op.details).toEqual({
        stake: { address: VOTE_ACCOUNT, amount: 5000n },
      });
    });

    it("should detect UNDELEGATE via deactivate", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig-undelegate", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeStakingTx([makeParsedIx("stake", "deactivate")], {
          signature: "sig-undelegate",
          preBalance: 5_000_000_000n,
          postBalance: 4_999_995_000n,
        }),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items).toHaveLength(1);
      const op = result.items[0];
      expect(op.type).toBe("UNDELEGATE");
      expect(op.value).toBe(0n);
      expect(op.details).toBeUndefined();
    });

    it("should detect WITHDRAW_UNBONDED via withdraw", async () => {
      const blockTime = 1700000000;
      const withdrawLamports = 2_000_000_000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig-withdraw", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeStakingTx(
          [
            makeParsedIx("stake", "withdraw", {
              stakeAccount: STAKE_ACCOUNT,
              lamports: withdrawLamports,
            }),
          ],
          {
            signature: "sig-withdraw",
            preBalance: 5_000_000_000n,
            postBalance: 6_999_995_000n,
            fee: 5000n,
          },
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items).toHaveLength(1);
      const op = result.items[0];
      expect(op.type).toBe("WITHDRAW_UNBONDED");
      expect(op.value).toBe(5000n);
      expect(op.details).toEqual({
        stake: { address: STAKE_ACCOUNT, amount: BigInt(withdrawLamports) },
      });
    });

    it("should detect DELEGATE via createAccount (not createAccountWithSeed)", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig-delegate-create2", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeStakingTx(
          [
            makeParsedIx("system", "createAccount"),
            makeParsedIx("stake", "initialize"),
            makeParsedIx("stake", "delegate", { voteAccount: VOTE_ACCOUNT }),
          ],
          { signature: "sig-delegate-create2" },
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items).toHaveLength(1);
      expect(result.items[0].type).toBe("DELEGATE");
    });

    it("should not set feesPayer on DELEGATE operation", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig-delegate", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeStakingTx([makeParsedIx("stake", "delegate", { voteAccount: VOTE_ACCOUNT })], {
          signature: "sig-delegate",
        }),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items[0].type).toBe("DELEGATE");
      expect(result.items[0].tx.feesPayer).toBeUndefined();
    });

    it("should not set feesPayer on UNDELEGATE operation", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig-undelegate", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeStakingTx([makeParsedIx("stake", "deactivate")], {
          signature: "sig-undelegate",
        }),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items[0].type).toBe("UNDELEGATE");
      expect(result.items[0].tx.feesPayer).toBeUndefined();
    });

    it("should not set feesPayer on WITHDRAW_UNBONDED operation", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig-withdraw", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeStakingTx(
          [
            makeParsedIx("stake", "withdraw", {
              stakeAccount: STAKE_ACCOUNT,
              lamports: 1_000_000_000n,
            }),
          ],
          { signature: "sig-withdraw" },
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items[0].type).toBe("WITHDRAW_UNBONDED");
      expect(result.items[0].tx.feesPayer).toBeUndefined();
    });

    it("should set feesPayer on native OUT operation (non-staking)", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig-out", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        {
          transaction: {
            signatures: ["sig-out"],
            message: {
              accountKeys: [
                { pubkey: new PublicKey(TEST_ADDRESS) },
                { pubkey: new PublicKey(TEST_RECIPIENT) },
              ],
              recentBlockhash: TEST_BLOCKHASH,
              instructions: [],
            },
          },
          meta: {
            fee: 5000n,
            preBalances: [1_000_000_000n, 0n],
            postBalances: [899_995_000n, 100_000_000n],
          },
        },
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items[0].type).toBe("OUT");
      expect(result.items[0].tx.feesPayer).toBe(TEST_ADDRESS);
    });
  });

  describe("token operations", () => {
    const TOKEN_PROGRAM_ID_STR = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
    const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
    const BONK_MINT = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";

    function makeTxWithTokenBalances(
      preTokenBalances: object[],
      postTokenBalances: object[],
      accountKeys: string[] = [TEST_ADDRESS],
    ) {
      return {
        transaction: {
          signatures: ["sig1"],
          message: {
            accountKeys: accountKeys.map(k => ({ pubkey: new PublicKey(k) })),
            recentBlockhash: TEST_BLOCKHASH,
            instructions: [],
          },
        },
        meta: {
          fee: 5000n,
          preBalances: accountKeys.map(() => 1_000_000n),
          postBalances: accountKeys.map(() => 1_000_000n),
          preTokenBalances,
          postTokenBalances,
        },
      };
    }

    it("types a lone burn instruction as BURN", async () => {
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime: 1700000000n, err: null },
      ]);
      const tx = makeTxWithTokenBalances(
        [
          {
            accountIndex: 0,
            mint: USDC_MINT,
            owner: TEST_ADDRESS,
            programId: TOKEN_PROGRAM_ID_STR,
            uiTokenAmount: { amount: "1000" },
          },
        ],
        [
          {
            accountIndex: 0,
            mint: USDC_MINT,
            owner: TEST_ADDRESS,
            programId: TOKEN_PROGRAM_ID_STR,
            uiTokenAmount: { amount: "400" },
          },
        ],
      );
      tx.transaction.message.instructions = [
        { program: "spl-token", parsed: { type: "burn", info: {} } },
      ] as never;
      mockGetParsedTransactions.mockResolvedValue([tx]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOp = result.items.find(op => op.asset.type !== "native");
      expect(tokenOp).toMatchObject({ type: "BURN", value: 600n });
      expect(tokenOp?.tx.feesAsset).toEqual({ type: "native" });
    });

    it.each([
      ["freezeAccount", "FREEZE"],
      ["thawAccount", "UNFREEZE"],
    ])("emits %s on the token account as %s", async (type, expected) => {
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime: 1700000000n, err: null },
      ]);
      const balance = {
        accountIndex: 0,
        mint: USDC_MINT,
        owner: TEST_ADDRESS,
        programId: TOKEN_PROGRAM_ID_STR,
        uiTokenAmount: { amount: "1000" },
      };
      const tx = makeTxWithTokenBalances([balance], [balance]);
      tx.transaction.message.instructions = [
        { program: "spl-token", parsed: { type, info: {} } },
      ] as never;
      mockGetParsedTransactions.mockResolvedValue([tx]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOp = result.items.find(op => op.asset.type !== "native");
      expect(tokenOp).toMatchObject({ type: expected, value: 0n });
    });

    it("still skips a token account the transaction left untouched", async () => {
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime: 1700000000n, err: null },
      ]);
      const balance = {
        accountIndex: 0,
        mint: USDC_MINT,
        owner: TEST_ADDRESS,
        programId: TOKEN_PROGRAM_ID_STR,
        uiTokenAmount: { amount: "1000" },
      };
      mockGetParsedTransactions.mockResolvedValue([makeTxWithTokenBalances([balance], [balance])]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items.find(op => op.asset.type !== "native")).toBeUndefined();
    });

    it("should detect a fully spent token (present in pre, absent from post)", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeTxWithTokenBalances(
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "5000000", decimals: 6, uiAmount: 5.0 },
            },
          ],
          [],
          [TEST_ADDRESS, TEST_RECIPIENT],
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(1);
      expect(tokenOps[0].type).toBe("OUT");
      expect(tokenOps[0].value).toBe(5_000_000n);
    });

    // Regression for LIVE-35047: Ledger Live / coin-service address token
    // sub-accounts by their token-account (ATA) address, but Solana's token
    // balance records only carry the wallet `owner`. Querying by the ATA must
    // still surface the token operation (previously the owner-only match dropped
    // it, making e.g. a swap's USDC leg invisible).
    it("surfaces token ops when queried by the token-account (ATA) address (LIVE-35047)", async () => {
      const blockTime = 1700000000;
      const TOKEN_ACCOUNT = "AVHhsobqNw3b3XD43fz7Crq3d3UxFYZfHAByh7ogZoeN";
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeTxWithTokenBalances(
          [
            {
              accountIndex: 1,
              mint: USDC_MINT,
              owner: TEST_ADDRESS, // Solana records the WALLET as owner, never the ATA
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: {
                amount: "3576636",
                decimals: 6,
                uiAmount: 3.576636,
              },
            },
          ],
          [
            {
              accountIndex: 1,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: {
                amount: "5112194",
                decimals: 6,
                uiAmount: 5.112194,
              },
            },
          ],
          [TEST_ADDRESS, TOKEN_ACCOUNT], // ATA is accountKeys[1]
        ),
      ]);

      // Query by the token-account address, not the wallet.
      const result = await listOperations(api, TEST_CONFIG, TOKEN_ACCOUNT, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(1);
      expect(tokenOps[0].type).toBe("IN");
      expect(tokenOps[0].value).toBe(1_535_558n);
      expect(tokenOps[0].asset).toEqual({
        type: "spl-token",
        assetReference: USDC_MINT,
        assetOwner: TEST_ADDRESS, // resolves to the wallet owner, not the queried ATA
      });
    });

    it("should skip tokens with zero delta", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeTxWithTokenBalances(
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "5000000", decimals: 6, uiAmount: 5.0 },
            },
          ],
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "5000000", decimals: 6, uiAmount: 5.0 },
            },
          ],
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(0);
    });

    it("should fall back to spl-token for unknown programId", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeTxWithTokenBalances(
          [],
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: "UnknownProgramId111111111111111111111111111",
              uiTokenAmount: { amount: "1000000", decimals: 6, uiAmount: 1.0 },
            },
          ],
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(1);
      expect(tokenOps[0].asset).toEqual({
        type: "spl-token",
        assetReference: USDC_MINT,
        assetOwner: TEST_ADDRESS,
      });
      expect(tokenOps[0].details).toEqual({
        ledgerOpType: "IN",
        assetAmount: "1000000",
        assetSenders: [],
        assetRecipients: [TEST_ADDRESS],
      });
    });

    it("names no recipient when none appears in the token balances", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeTxWithTokenBalances(
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "5000000", decimals: 6, uiAmount: 5.0 },
            },
          ],
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "3000000", decimals: 6, uiAmount: 3.0 },
            },
          ],
          [TEST_ADDRESS, TEST_RECIPIENT],
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(1);
      expect(tokenOps[0].type).toBe("OUT");
      expect(tokenOps[0].recipients).toEqual([]);
      expect(tokenOps[0].senders).toEqual([TEST_ADDRESS]);
    });

    it("should handle token operation with no counterparty (single account)", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeTxWithTokenBalances(
          [],
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "1000000", decimals: 6, uiAmount: 1.0 },
            },
          ],
          [TEST_ADDRESS],
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(1);
      expect(tokenOps[0].type).toBe("IN");
      expect(tokenOps[0].senders).toEqual([]);
      expect(tokenOps[0].recipients).toEqual([TEST_ADDRESS]);
    });

    it("should handle multiple token changes in a single transaction", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeTxWithTokenBalances(
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "5000000", decimals: 6, uiAmount: 5.0 },
            },
          ],
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "3000000", decimals: 6, uiAmount: 3.0 },
            },
            {
              accountIndex: 0,
              mint: BONK_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "9000000", decimals: 5, uiAmount: 90.0 },
            },
          ],
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(2);

      const usdcOp = tokenOps.find(
        op => (op.asset as { assetReference?: string }).assetReference === USDC_MINT,
      )!;
      expect(usdcOp.type).toBe("OUT");
      expect(usdcOp.value).toBe(2_000_000n);

      const bonkOp = tokenOps.find(
        op => (op.asset as { assetReference?: string }).assetReference === BONK_MINT,
      )!;
      expect(bonkOp.type).toBe("IN");
      expect(bonkOp.value).toBe(9_000_000n);
    });

    it("should find counterparty in postTokenBalances when absent from preTokenBalances (new ATA)", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeTxWithTokenBalances(
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "5000000", decimals: 6, uiAmount: 5.0 },
            },
          ],
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "3000000", decimals: 6, uiAmount: 3.0 },
            },
            {
              accountIndex: 1,
              mint: USDC_MINT,
              owner: TEST_RECIPIENT,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "2000000", decimals: 6, uiAmount: 2.0 },
            },
          ],
          [TEST_ADDRESS, TEST_RECIPIENT],
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(1);
      expect(tokenOps[0].type).toBe("OUT");
      expect(tokenOps[0].recipients).toEqual([TEST_RECIPIENT]);
    });

    it("should not flag token operations as internal", async () => {
      const blockTime = 1700000000;
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        makeTxWithTokenBalances(
          [],
          [
            {
              accountIndex: 0,
              mint: USDC_MINT,
              owner: TEST_ADDRESS,
              programId: TOKEN_PROGRAM_ID_STR,
              uiTokenAmount: { amount: "1000000", decimals: 6, uiAmount: 1.0 },
            },
          ],
          [TEST_ADDRESS],
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOps = result.items.filter(op => op.asset.type !== "native");
      expect(tokenOps).toHaveLength(1);
      expect(tokenOps[0].details).not.toHaveProperty("internal");
    });

    it("keeps each mint's counterparties to its own operation on a swap", async () => {
      const usdcPool = "4iWtrn54zi89sHQv6xHyYwDsrPJvqcSKRJGBLrbErCsx";
      const bonkPool = "8vCyX7oB6Pc3pbWMGYYZF5pbSnAdQ7Gyr32JqxqCy8ZR";
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime: 1700000000n, err: null },
      ]);
      const balance = (accountIndex: number, mint: string, owner: string, amount: string) => ({
        accountIndex,
        mint,
        owner,
        programId: TOKEN_PROGRAM_ID_STR,
        uiTokenAmount: { amount },
      });
      mockGetParsedTransactions.mockResolvedValue([
        makeTxWithTokenBalances(
          [
            balance(0, USDC_MINT, TEST_ADDRESS, "1000"),
            balance(1, USDC_MINT, usdcPool, "0"),
            balance(2, BONK_MINT, TEST_ADDRESS, "0"),
            balance(3, BONK_MINT, bonkPool, "500"),
          ],
          [
            balance(0, USDC_MINT, TEST_ADDRESS, "0"),
            balance(1, USDC_MINT, usdcPool, "1000"),
            balance(2, BONK_MINT, TEST_ADDRESS, "500"),
            balance(3, BONK_MINT, bonkPool, "0"),
          ],
          [TEST_ADDRESS, usdcPool, TEST_ADDRESS, bonkPool],
        ),
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const byMint = new Map(
        result.items
          .filter(op => op.asset.type !== "native")
          .map(op => [(op.asset as { assetReference: string }).assetReference, op]),
      );
      expect(byMint.get(USDC_MINT)).toMatchObject({
        type: "OUT",
        senders: [TEST_ADDRESS],
        recipients: [usdcPool],
      });
      expect(byMint.get(BONK_MINT)).toMatchObject({
        type: "IN",
        senders: [bonkPool],
        recipients: [TEST_ADDRESS],
      });
    });
  });

  describe("closed token accounts", () => {
    const TOKEN_PROGRAM_ID_STR2 = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
    const MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

    it("names the wallet, not its token account, when the account is gone from the post balances", async () => {
      const ownerAta = "4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T";
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime: 1700000000n, err: null },
      ]);
      mockGetParsedTransactions.mockResolvedValue([
        {
          transaction: {
            signatures: ["sig1"],
            message: {
              accountKeys: [
                { pubkey: new PublicKey(ownerAta) },
                { pubkey: new PublicKey(TEST_ADDRESS) },
              ],
              recentBlockhash: TEST_BLOCKHASH,
              instructions: [],
            },
          },
          meta: {
            fee: 5000n,
            preBalances: [1_000_000n, 1_000_000n],
            postBalances: [1_000_000n, 1_000_000n],
            preTokenBalances: [
              {
                accountIndex: 0,
                mint: MINT,
                owner: TEST_ADDRESS,
                programId: TOKEN_PROGRAM_ID_STR2,
                uiTokenAmount: { amount: "1000" },
              },
            ],
            postTokenBalances: [],
          },
        },
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const tokenOp = result.items.find(op => op.asset.type !== "native");
      expect(tokenOp).toMatchObject({ type: "OUT", senders: [TEST_ADDRESS] });
      expect(tokenOp!.senders).not.toContain(ownerAta);
    });
  });

  describe("multi-source paging", () => {
    const MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
    const PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";

    it("nets a consolidation between two token accounts of the same mint", async () => {
      const ataA = "4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T";
      const ataB = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
      mockGetSignaturesForAddress.mockResolvedValue([
        { signature: "sig1", slot: 100n, blockTime: 1700000000n, err: null },
      ]);
      const bal = (accountIndex: number, amount: string) => ({
        accountIndex,
        mint: MINT,
        owner: TEST_ADDRESS,
        programId: PROGRAM,
        uiTokenAmount: { amount },
      });
      mockGetParsedTransactions.mockResolvedValue([
        {
          transaction: {
            signatures: ["sig1"],
            message: {
              accountKeys: [{ pubkey: new PublicKey(ataA) }, { pubkey: new PublicKey(ataB) }],
              recentBlockhash: TEST_BLOCKHASH,
              instructions: [],
            },
          },
          meta: {
            fee: 5000n,
            preBalances: [1_000_000n, 1_000_000n],
            postBalances: [1_000_000n, 1_000_000n],
            preTokenBalances: [bal(0, "100"), bal(1, "0")],
            postTokenBalances: [bal(0, "0"), bal(1, "100")],
          },
        },
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items.filter(op => op.asset.type !== "native")).toHaveLength(0);
    });

    it("rediscovers the token streams a pre-change cursor never knew about", async () => {
      mockGetParsedTokenAccountsByOwner.mockResolvedValue({
        value: [await ataFixture(USDC_MINT_FIXTURE)],
      });
      mockGetSignaturesForAddress.mockResolvedValue([]);

      await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
        cursor: "bareSig",
      });

      const asked = mockGetSignaturesForAddressBatch.mock.calls[0][0];
      expect(asked.map(r => r.address)).toEqual([
        TEST_ADDRESS,
        await ataAddressOf(USDC_MINT_FIXTURE),
      ]);
      expect(asked[0].opts).toMatchObject({ before: "bareSig" });
      expect(asked[1].opts).not.toHaveProperty("before");
    });

    it("does not strand a token account whose signatures are all shared with the owner", async () => {
      const ata = await ataAddressOf(USDC_MINT_FIXTURE);
      mockGetParsedTokenAccountsByOwner.mockResolvedValue({
        value: [await ataFixture(USDC_MINT_FIXTURE)],
      });
      const shared = { signature: "shared", slot: 100n, blockTime: 1700000000n, err: null };
      mockGetSignaturesForAddress.mockImplementation(async (source: string) =>
        source === TEST_ADDRESS || source === ata ? [shared] : [],
      );
      mockGetParsedTransactions.mockResolvedValue([
        {
          transaction: {
            signatures: ["shared"],
            message: {
              accountKeys: [
                { pubkey: new PublicKey(TEST_ADDRESS) },
                { pubkey: new PublicKey(TEST_RECIPIENT) },
              ],
              recentBlockhash: TEST_BLOCKHASH,
              instructions: [],
            },
          },
          meta: { fee: 5000n, preBalances: [1_000_000n, 0n], postBalances: [794_000n, 200_000n] },
        },
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
        limit: 1,
      });

      expect(result.items.length).toBeGreaterThan(0);
      const cursors = JSON.parse(Buffer.from(result.next as string, "base64").toString());
      expect(cursors[ata]).toBe("shared");
    });

    it("keeps a token-account signature the owner's own stream never returned", async () => {
      const ata = await ataAddressOf(USDC_MINT_FIXTURE);
      mockGetParsedTokenAccountsByOwner.mockResolvedValue({
        value: [await ataFixture(USDC_MINT_FIXTURE)],
      });
      const onlyOnAta = { signature: "ataOnly", slot: 100n, blockTime: 1700000000n, err: null };
      mockGetSignaturesForAddress.mockImplementation(async (source: string) =>
        source === ata ? [onlyOnAta] : [],
      );
      mockGetParsedTransactions.mockResolvedValue([
        {
          transaction: {
            signatures: ["ataOnly"],
            message: {
              accountKeys: [
                { pubkey: new PublicKey(TEST_ADDRESS) },
                { pubkey: new PublicKey(TEST_RECIPIENT) },
              ],
              recentBlockhash: TEST_BLOCKHASH,
              instructions: [],
            },
          },
          meta: { fee: 5000n, preBalances: [1_000_000n, 0n], postBalances: [794_000n, 200_000n] },
        },
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items.length).toBeGreaterThan(0);
    });

    it("asks every token account for its signatures in a single batched request", async () => {
      const mints = MANY_MINTS_FIXTURE.slice(0, 20);
      mockGetParsedTokenAccountsByOwner.mockResolvedValue({
        value: await Promise.all(mints.map(ataFixture)),
      });
      mockGetSignaturesForAddress.mockResolvedValue([]);

      await listOperations(api, TEST_CONFIG, TEST_ADDRESS, { minHeight: 0, order: "desc" });

      expect(mockGetSignaturesForAddressBatch).toHaveBeenCalledTimes(1);
      expect(mockGetSignaturesForAddressBatch.mock.calls[0][0]).toHaveLength(21);
    });

    it("splits the parsed-transaction request into batches the RPC payload can carry", async () => {
      const signatures = Array.from({ length: 150 }, (_, i) => ({
        signature: `sig${i}`,
        slot: BigInt(1000 - i),
        blockTime: 1700000000,
        err: null,
      }));
      mockGetSignaturesForAddress.mockImplementation(async (_source, options) =>
        options?.before ? [] : signatures,
      );
      mockGetParsedTransactions.mockResolvedValue([]);

      await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
        limit: 150,
      });

      const sizes = mockGetParsedTransactions.mock.calls.map(([batch]) => batch.length);
      expect(sizes).toEqual([100, 50]);
    });

    it("reads the page and batch sizes from the coin config", async () => {
      const signatures = Array.from({ length: 70 }, (_, i) => ({
        signature: `sig${i}`,
        slot: BigInt(1000 - i),
        blockTime: 1700000000,
        err: null,
      }));
      mockGetSignaturesForAddress.mockImplementation(async (_source, options) =>
        options?.before ? [] : signatures,
      );
      mockGetParsedTransactions.mockResolvedValue([]);
      const config = { ...TEST_CONFIG, node: { maxTxQuery: 70, batchSize: 30 } };

      await listOperations(api, config, TEST_ADDRESS, { minHeight: 0, order: "desc" });

      expect(mockGetSignaturesForAddress).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ limit: 70 }),
      );
      const sizes = mockGetParsedTransactions.mock.calls.map(([batch]) => batch.length);
      expect(sizes).toEqual([30, 30, 10]);
    });

    it("keeps reading when a whole batch yields no operation, instead of ending the sync", async () => {
      const firstPage = Array.from({ length: 100 }, (_, i) => ({
        signature: `old${i}`,
        slot: BigInt(1000 - i),
        blockTime: 1700000000,
        err: null,
      }));
      mockGetSignaturesForAddress.mockImplementation(async (_source, options) =>
        options?.before
          ? [{ signature: "recent", slot: 500n, blockTime: 1700000100n, err: null }]
          : firstPage,
      );
      mockGetParsedTransactions.mockImplementation(async (sigs: string[]) =>
        sigs.includes("recent")
          ? [
              {
                transaction: {
                  signatures: ["recent"],
                  message: {
                    accountKeys: [
                      { pubkey: new PublicKey(TEST_ADDRESS) },
                      { pubkey: new PublicKey(TEST_RECIPIENT) },
                    ],
                    recentBlockhash: TEST_BLOCKHASH,
                    instructions: [],
                  },
                },
                meta: {
                  fee: 5000n,
                  preBalances: [1_000_000n, 0n],
                  postBalances: [794_000n, 200_000n],
                },
              },
            ]
          : sigs.map(() => null),
      );

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      expect(result.items.length).toBeGreaterThan(0);
      expect(mockGetSignaturesForAddress).toHaveBeenCalledTimes(2);
    });
  });

  describe("ordering across signature sources", () => {
    it("returns operations newest-first even when the older one comes from the owner stream", async () => {
      const ata = await ataAddressOf(USDC_MINT_FIXTURE);
      const sender = "4iWtrn54zi89sHQv6xHyYwDsrPJvqcSKRJGBLrbErCsx";
      mockGetParsedTokenAccountsByOwner.mockResolvedValue({
        value: [await ataFixture(USDC_MINT_FIXTURE)],
      });
      mockGetSignaturesForAddress.mockImplementation(async (source: string) =>
        source === TEST_ADDRESS
          ? [{ signature: "sig-old", slot: 100n, blockTime: 1700000000n, err: null }]
          : [{ signature: "sig-new", slot: 200n, blockTime: 1700000100n, err: null }],
      );
      mockGetParsedTransactions.mockResolvedValue([
        {
          transaction: {
            signatures: ["sig-old"],
            message: {
              accountKeys: [
                { pubkey: new PublicKey(TEST_ADDRESS) },
                { pubkey: new PublicKey(TEST_RECIPIENT) },
              ],
              recentBlockhash: TEST_BLOCKHASH,
              instructions: [],
            },
          },
          meta: { fee: 5000n, preBalances: [1_000_000n, 0n], postBalances: [794_000n, 200_000n] },
        },
        {
          transaction: {
            signatures: ["sig-new"],
            message: {
              accountKeys: [{ pubkey: new PublicKey(ata) }, { pubkey: new PublicKey(sender) }],
              recentBlockhash: TEST_BLOCKHASH,
              instructions: [],
            },
          },
          meta: {
            fee: 5000n,
            preBalances: [1_000_000n, 1_000_000n],
            postBalances: [1_000_000n, 1_000_000n],
            preTokenBalances: [
              {
                accountIndex: 0,
                mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
                owner: TEST_ADDRESS,
                programId: TOKEN_PROGRAM_ID.toBase58(),
                uiTokenAmount: { amount: "0" },
              },
            ],
            postTokenBalances: [
              {
                accountIndex: 0,
                mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
                owner: TEST_ADDRESS,
                programId: TOKEN_PROGRAM_ID.toBase58(),
                uiTokenAmount: { amount: "1000" },
              },
            ],
          },
        },
      ]);

      const result = await listOperations(api, TEST_CONFIG, TEST_ADDRESS, {
        minHeight: 0,
        order: "desc",
      });

      const heights = result.items.map(op => op.tx.block.height);
      expect(heights).toEqual([...heights].sort((a, b) => b - a));
      expect(heights[0]).toBe(200);
    });
  });

  describe("dropMemoLengthPrefixIfAny", () => {
    it.each([
      ["[5] hello", "hello"],
      ["[6] héllo", "héllo"],
      ["[11] 🚀 to moon", "🚀 to moon"],
    ])("drops the length prefix of %s", (raw, expected) => {
      expect(dropMemoLengthPrefixIfAny(raw)).toBe(expected);
    });

    it.each(["no prefix at all", "[not a number] x", "[5]no space"])(
      "leaves %s untouched",
      memo => {
        expect(dropMemoLengthPrefixIfAny(memo)).toBe(memo);
      },
    );
  });
});
