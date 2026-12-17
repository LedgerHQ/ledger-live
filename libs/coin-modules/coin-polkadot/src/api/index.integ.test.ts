import type {
  CoinModuleApi,
  MemoNotSupported,
  Operation,
} from "@ledgerhq/coin-module-framework/api/index";
import { withDefaults } from "@ledgerhq/coin-module-framework/api/index";
import { polkadotDefaults, type PolkadotCoinConfig } from "../config";
import type { PolkadotTxData } from "../types";
import { createMockPolkadotContext } from "../test/config.fixture";
import polkadotAPI from "../network";
import { createApi } from ".";
import { ApiPromise, HttpProvider, Keyring } from "@polkadot/api";
import { type ProviderInterface } from "@polkadot/rpc-provider/types";
import { cryptoWaitReady, encodeAddress, hdLedger, mnemonicGenerate } from "@polkadot/util-crypto";

describe("Polkadot Api", () => {
  let module: CoinModuleApi<PolkadotCoinConfig, MemoNotSupported, PolkadotTxData>;
  const mainnetConfig: PolkadotCoinConfig = polkadotDefaults.assethub_polkadot;
  const context = createMockPolkadotContext(mainnetConfig);
  const address = "144HGaYrSdK3543bi26vT6Rd8Bg7pLPMipJNr2WLc3NuHgD2";

  beforeAll(() => {
    module = withDefaults(createApi("polkadot"));
  });

  describe("estimateFees", () => {
    it("returns a default value", async () => {
      // Given
      const amount = BigInt(100);

      // When
      const { value } = await module.estimateFees(context, {
        intentType: "transaction",
        asset: { type: "native" },
        type: "send",
        sender: address,
        recipient: "address",
        amount,
        data: { type: "polkadot" },
      });

      expect(value).toBeGreaterThanOrEqual(BigInt(1));
    });
  });

  describe("listOperations", () => {
    it.skip("returns a list regarding address parameter", async () => {
      // When
      const { items: tx } = await module.listOperations(context, address, {
        minHeight: 0,
        order: "asc",
      });

      // Then
      expect(tx.length).toBeGreaterThanOrEqual(1);
      tx.forEach((operation: Operation) => {
        expect(operation.senders.concat(operation.recipients)).toContainEqual(address);
      });
    }, 20000);

    it.skip("returns all operations", async () => {
      // When
      const { items: tx } = await module.listOperations(context, address, {
        minHeight: 0,
        order: "asc",
      });

      // Then
      const checkSet = new Set(tx.map((elt: Operation) => elt.tx.hash));
      expect(checkSet.size).toEqual(tx.length);
    });
  });

  describe("lastBlock", () => {
    it("returns last block info", async () => {
      // When
      const result = await module.lastBlock(context);

      // Then
      expect(result.hash).toMatch(/^0x[a-fA-F0-9]{64}$/);
      expect(result.height).toBeGreaterThan(0);
      expect(result.time).toBeInstanceOf(Date);
    });
  });

  describe("getBlock", () => {
    it("returns a block with its transfers and fees", async () => {
      const block = await module.getBlock(context, 22653132);

      expect(block.info).toEqual({
        height: 22653132,
        hash: "0xdfb85c23d2f195e70e87418cb8d3889b1a5a7cb22d46447b6c5d40b9b7eae1fc",
        time: new Date(1793704368000),
        parent: {
          height: 22653131,
          hash: "0xcfd1fab61599d8545e3f74f127fcd05ebfba9ec374ddf6bb227ae8b123d06ec1",
        },
      });
      expect(block.transactions).toContainEqual({
        hash: "0x36e4a2ce49d2a2aeff288dfdfd91c9c3ab8d66ec361b72a6b7eb7935569c18cb",
        failed: false,
        operations: [
          {
            type: "transfer",
            address: "12burmzVh1dCeZ9KRUV6Pmtabg9MNBNkCh9K7pbzV8dV7xrf",
            peer: "16QX2GpD4o5FE1bTobpPq7qJYER6rosUbo732jLQtFxfZwAQ",
            asset: { type: "native" },
            amount: -10000000n,
          },
          {
            type: "transfer",
            address: "16QX2GpD4o5FE1bTobpPq7qJYER6rosUbo732jLQtFxfZwAQ",
            peer: "12burmzVh1dCeZ9KRUV6Pmtabg9MNBNkCh9K7pbzV8dV7xrf",
            asset: { type: "native" },
            amount: 10000000n,
          },
        ],
        fees: 8808355n,
        feesAsset: { type: "native" },
        feesPayer: "12burmzVh1dCeZ9KRUV6Pmtabg9MNBNkCh9K7pbzV8dV7xrf",
        details: { palletMethod: "balances.transferKeepAlive" },
      });
    });

    it("returns the latest block", async () => {
      const { height, hash } = await module.lastBlock(context);

      const { info } = await module.getBlock(context, height);

      expect(info).toMatchObject({ height, hash });
    });

    it("rejects a block that does not exist yet", async () => {
      await expect(module.getBlock(context, Number.MAX_SAFE_INTEGER)).rejects.toThrow(/not found/);
    });
  });

  describe("getBlockInfo", () => {
    it("returns the block info with its timestamp and parent", async () => {
      const info = await module.getBlockInfo(context, 22653132);

      expect(info).toEqual({
        height: 22653132,
        hash: "0xdfb85c23d2f195e70e87418cb8d3889b1a5a7cb22d46447b6c5d40b9b7eae1fc",
        time: new Date(1793704368000),
        parent: {
          height: 22653131,
          hash: "0xcfd1fab61599d8545e3f74f127fcd05ebfba9ec374ddf6bb227ae8b123d06ec1",
        },
      });
    });

    it("rejects a block that does not exist yet", async () => {
      await expect(module.getBlockInfo(context, Number.MAX_SAFE_INTEGER)).rejects.toThrow(
        /not found/,
      );
    });
  });

  describe("getBalance", () => {
    it("should fetch balance", async () => {
      // When
      const result = await module.getBalance(context, address);

      // Then
      expect(result[0].asset).toEqual({ type: "native" });
      expect(result[0].value).toBeGreaterThan(0);
    }, 10000);
  });

  describe("broadcast", () => {
    it("should throw an error if the transaction is not valid", async () => {
      const senderSeed = mnemonicGenerate(24);
      const receiverSeed = mnemonicGenerate(24);

      const senderKeyPair = hdLedger(senderSeed, "m/44'/354'/0'/0'/0'");
      const receiverKeyPair = hdLedger(receiverSeed, "m/44'/354'/0'/0'/0'");

      const receiverAddress = encodeAddress(receiverKeyPair.publicKey, 0);

      await cryptoWaitReady();

      const provider = new HttpProvider(polkadotDefaults.assethub_polkadot.node.url);
      const api = await ApiPromise.create({
        provider: provider as ProviderInterface,
        noInitWarn: true,
      });

      try {
        const signerPair = new Keyring().addFromPair(senderKeyPair);
        const signedTx = await api.tx.balances
          .transferKeepAlive(receiverAddress, 15_000_000_000n)
          .signAsync(signerPair, { nonce: 0 });

        await expect(module.broadcast(context, signedTx.toHex())).rejects.toThrow(
          /FundsUnavailable/,
        );
      } finally {
        await api.disconnect();
      }
    });
  });

  describe("craftTransaction", () => {
    it("returns a raw transaction", async () => {
      // When
      const result = await module.craftTransaction(context, {
        intentType: "transaction",
        asset: { type: "native" },
        type: "send",
        sender: address,
        recipient: "16YreVmGhM8mNMqnsvK7rn7b1e4SKYsTfFUn4UfCZ65BgDjh",
        amount: BigInt(10),
        data: { type: "polkadot" },
      });

      // Then
      const crafted = JSON.parse(result.transaction);
      expect(crafted.unsigned.method).toBe(
        "0x0a0300f578e65647d6c76b4d05a74e6c2d33d87f32d8d16959400b38ab97d758eb061928",
      );
      expect(crafted.payload).toMatch(/^0x[0-9a-f]+$/);
      expect(crafted.metadataBlob).toMatch(/^0x[0-9a-f]+$/);
    });
  });

  describe("staking modes", () => {
    const stakingIntent = (data: PolkadotTxData) => ({
      intentType: "transaction" as const,
      asset: { type: "native" as const },
      type: data.mode ?? "send",
      sender: address,
      recipient: "",
      amount: BigInt(10_000_000_000),
      data,
    });

    it.each<[string, PolkadotTxData]>([
      ["bond", { type: "polkadot", mode: "bond", isFirstBond: true, rewardDestination: "Stash" }],
      ["bondExtra", { type: "polkadot", mode: "bond", isFirstBond: false }],
      ["unbond", { type: "polkadot", mode: "unbond" }],
      ["rebond", { type: "polkadot", mode: "rebond" }],
      ["withdrawUnbonded", { type: "polkadot", mode: "withdrawUnbonded", numSlashingSpans: 0 }],
      ["nominate", { type: "polkadot", mode: "nominate", validators: [address] }],
      ["chill", { type: "polkadot", mode: "chill" }],
      ["setController", { type: "polkadot", mode: "setController" }],
      [
        "payoutStakers",
        { type: "polkadot", mode: "claimReward", validators: [address], era: "100" },
      ],
    ])("crafts and estimates staking.%s against the runtime metadata", async (method, data) => {
      const intent = stakingIntent(data);

      const { transaction } = await module.craftTransaction(context, intent);
      const { value: fees } = await module.estimateFees(context, intent);

      const { registry } = await polkadotAPI.getRegistry(mainnetConfig, "assethub_polkadot");
      const call = registry.createType("Call", JSON.parse(transaction).unsigned.method);
      expect(`${call.section}.${call.method}`).toBe(`staking.${method}`);
      expect(fees).toBeGreaterThan(0n);
    });

    it("validates a nomination with a malformed target instead of failing its fee estimate", async () => {
      const intent = stakingIntent({
        type: "polkadot",
        mode: "nominate",
        validators: ["not-an-address"],
      });

      const { errors } = await module.validateIntent(
        context,
        intent,
        await module.getBalance(context, address),
      );

      expect(errors.staking).toBeInstanceOf(Error);
    });
  });
});
