import type {
  CoinModuleApi,
  FeeEstimation,
  Operation,
} from "@ledgerhq/coin-module-framework/api/types";
import { withDefaults } from "@ledgerhq/coin-module-framework/api/index";
import { type SuiCoinConfig, type SuiContext, suiDefaults } from "../config";
import { STAKE_DELEGATOR } from "../test/fixtures";
import { DEFAULT_LEDGER_VALIDATOR, LIST_OPERATIONS_PAGE_SIZE } from "../tuning";
import { createApi } from ".";

describe("Sui Api", () => {
  let module: CoinModuleApi<SuiCoinConfig>;
  const SENDER = "0xc6dcb5b920f2fdb751b4a8bad800a4ee04257020d8d6e493c8103b760095016e";
  const RECIPIENT = "0xba7080172a6d957b9ed2e3eb643529860be963cf4af896fb84f1cde00f46b561";

  const config: SuiCoinConfig = {
    ...suiDefaults.sui,
    status: { type: "active" },
    features: { transport: "grpc" },
    ledgerClientVersion: "lld/2.124.0-dev",
  };

  const context: SuiContext = {
    config: async () => config,
    logger: () => {},
  };

  beforeAll(() => {
    module = withDefaults(createApi());
  });

  describe("estimateFees", () => {
    it("returns a default value", async () => {
      // Given
      const amount = BigInt(100_000);

      // When
      const result: FeeEstimation = await module.estimateFees(context, {
        intentType: "transaction",
        asset: { type: "native" },
        type: "send",
        sender: SENDER,
        recipient: RECIPIENT,
        amount: amount,
      });

      // Then
      expect(result.value).toBeGreaterThan(0);
    });
  });

  describe("listOperations, testing cursor logic", () => {
    // this account has a lot of operations
    const binance = "0x935029ca5219502a47ac9b69f556ccf6e2198b5e7815cf50f68846f723739cbd";

    async function testListOperations(order: "asc" | "desc" | undefined) {
      const { items: operations1, next: token1 } = await module.listOperations(context, binance, {
        minHeight: 0,
        ...(order ? { order } : {}),
      });

      expect(operations1.length).toBeGreaterThan(2);
      expect(token1).toEqual(expect.any(String));
      expect(token1!.length).toBeGreaterThan(0);

      const { items: operations2 } = await module.listOperations(
        context,
        binance,
        token1
          ? {
              minHeight: 0,
              cursor: token1,
              ...(order ? { order } : {}),
            }
          : {
              minHeight: 0,
              ...(order ? { order } : {}),
            },
      );
      expect(operations2.length).toBeGreaterThan(2);
      expect(operations2[0].tx.hash).not.toBe(operations1[0].tx.hash);

      // check that none of the operations in operations2 are in operations1
      const hashes1 = new Set(operations1.map(op => op.tx.hash));
      const overlapping = operations2.filter(op => hashes1.has(op.tx.hash));
      if (overlapping.length > 0) {
        const cursorTs = token1!.split(":")[0];
        console.error(
          `[DIAG] order=${order} cursor=${token1} p1=${operations1.length}ops p2=${operations2.length}ops overlap=${overlapping.length}`,
        );
        console.error(
          `[DIAG] p1: first=${operations1[0].tx.hash}(${operations1[0].tx.date.toISOString()}) last=${operations1.at(-1)!.tx.hash}(${operations1.at(-1)!.tx.date.toISOString()})`,
        );
        console.error(
          `[DIAG] p2: first=${operations2[0].tx.hash}(${operations2[0].tx.date.toISOString()}) last=${operations2.at(-1)!.tx.hash}(${operations2.at(-1)!.tx.date.toISOString()})`,
        );
        for (const op of overlapping) {
          const p1 = operations1.find(o => o.tx.hash === op.tx.hash)!;
          console.error(
            `[DIAG] overlap: hash=${op.tx.hash} p1_date=${p1.tx.date.toISOString()} p2_date=${op.tx.date.toISOString()} p1_block=${p1.tx.block.height} p2_block=${op.tx.block.height}`,
          );
        }
        const sameTs = operations1.filter(op => op.tx.date.getTime().toString() === cursorTs);
        console.error(`[DIAG] same-ts cluster at cursor: ${sameTs.length} ops on page1`);
      }
      expect(overlapping).toEqual([]);
    }

    it("should fetch operations successfully in desc order", async () => {
      await testListOperations("desc");
    });
    it("should fetch operations successfully in asc order", async () => {
      await testListOperations("asc");
    });
    it("should fetch operations successfully in default order", async () => {
      await testListOperations(undefined);
    });

    it("shouldn't return cursor on last page", async () => {
      const { items: operations, next: cursor } = await module.listOperations(
        context,
        "0xd8908c165dee785924e7421a0fd0418a19d5daeec395fd505a92a0fd3117e428",
        { minHeight: 0, order: "asc" },
      );

      expect(operations.length).toBeLessThan(LIST_OPERATIONS_PAGE_SIZE);
      expect(operations.length).toBeGreaterThan(0);

      expect(cursor).toBeUndefined();
    });

    it("should return asc results equal to reversed desc results", async () => {
      const address = "0x766ff1061aaad7241d1a8ebeadced7b3f7bd3c5f12dfd7a0e49bb1684855eb11";
      const maxPages = 20;

      const fetchAllHashes = async (order: "asc" | "desc"): Promise<string[]> => {
        const hashes: string[] = [];
        let cursor: string | undefined;
        let pageCount = 0;

        for (let page = 0; page < maxPages; page++) {
          const { items, next } = await module.listOperations(context, address, {
            minHeight: 0,
            order,
            ...(cursor ? { cursor } : {}),
          });

          pageCount += 1;
          hashes.push(...items.map(operation => operation.tx.hash));
          if (!next) {
            if (pageCount === 1) {
              throw new Error(
                `Fetched only one page for ${order} operations on ${address}. ` +
                  "This account is too small for this test, setup a bigger one to cover pagination.",
              );
            }
            return hashes;
          }
          cursor = next;
        }

        throw new Error(
          `Exceeded max pages (${maxPages}) while fetching ${order} operations for ${address}. ` +
            "This account is too big for this test, setup a smaller one to keep test fast.",
        );
      };

      const [ascHashes, descHashes] = await Promise.all([
        fetchAllHashes("asc"),
        fetchAllHashes("desc"),
      ]);

      expect(ascHashes.length).toBeGreaterThanOrEqual(54);
      expect(new Set(ascHashes).size).toBe(ascHashes.length);
      expect(new Set(descHashes).size).toBe(descHashes.length);
      expect(ascHashes).toEqual([...descHashes].reverse());
    });
  });

  describe("listOperations (staking)", () => {
    let txs: Operation[];

    beforeAll(async () => {
      const result = await module.listOperations(
        context,
        "0x13d73cab19d2cf14e39289b122ed93fb0f9edd00e4c829e0cefb1f0611c54a8f",
        { minHeight: 0, order: "asc" },
      );
      txs = result.items;
    });

    it("should map undelegate operations when it's not the first move call", async () => {
      const tx1 = txs.find(t => t.id === "4UtCqCH3oNEdaprZR9UjaMGg6HgLn3V3q3FEcvs5vieM");
      expect(tx1?.type).toBe("UNDELEGATE");
      const tx2 = txs.find(t => t.id === "JEGnHCx2mtpDin216kbUBXm7V5rdMSPSUmgYbP3yxTEf");
      expect(tx2?.type).toBe("UNDELEGATE");
    });
  });

  describe("listOperations", () => {
    let txs: Operation[];

    beforeAll(async () => {
      const result = await module.listOperations(context, SENDER, { minHeight: 0, order: "asc" });
      txs = result.items;
    });

    it("returns a list regarding address parameter", async () => {
      expect(txs.length).toBeGreaterThanOrEqual(10);
      txs.forEach(operation => {
        expect(operation.senders.concat(operation.recipients)).toContain(SENDER);
      });
    });

    it("returns all operations", async () => {
      expect(txs.length).toBeGreaterThanOrEqual(10);
      const checkSet = new Set(txs.map(elt => elt.tx.hash));
      expect(checkSet.size).toBeLessThanOrEqual(txs.length);
    });

    it("at least one operation should be IN", async () => {
      expect(txs.length).toBeGreaterThanOrEqual(10);
      expect(txs.some(t => t.type === "IN")).toBe(true);
    });

    it("at least one operation should be OUT", async () => {
      expect(txs.length).toBeGreaterThanOrEqual(10);
      const outTxs = txs.filter(t => t.type === "OUT");
      expect(outTxs.length).toBeGreaterThanOrEqual(1);
      expect(outTxs.every(t => t.tx.feesPayer !== undefined)).toBe(true);
      // this expectation holds unless all txs are "sponsored"
      expect(outTxs.some(t => t.tx.feesPayer === SENDER)).toBe(true);
    });

    it("uses the minHeight to filter", async () => {
      const { items: minHeightTxs } = await module.listOperations(context, SENDER, {
        minHeight: 154925948,
        order: "asc",
      });
      expect(txs.length).toBeGreaterThanOrEqual(minHeightTxs.length);
    });

    it("maps a known incoming transfer of the address to its operation shape", async () => {
      expect(txs).toContainEqual({
        id: "3PPknnwqbx8F7EeBCUZMUqC4aKKZmj2fXH3CJFLXdbL6",
        type: "IN",
        value: 60_500_000_000n,
        asset: { type: "native" },
        senders: ["0x56c8b7ba565a7852265ee23695a0347102d7ad60f0db46091458f55f37424e6c"],
        recipients: [SENDER],
        tx: {
          hash: "3PPknnwqbx8F7EeBCUZMUqC4aKKZmj2fXH3CJFLXdbL6",
          date: new Date("2025-04-30T22:46:02.473Z"),
          fees: -13_812_040n,
          feesAsset: { type: "native" },
          feesPayer: "0x56c8b7ba565a7852265ee23695a0347102d7ad60f0db46091458f55f37424e6c",
          failed: false,
          block: {
            height: 139910600,
            hash: "DePxjGdALq6yJ72jN3knNefMvrErmws8tQMdvAbZ58KB",
            time: new Date("2025-04-30T22:46:02.473Z"),
          },
        },
      });
    });

    it("returns block height as a number", async () => {
      txs.forEach(t => {
        expect(t.tx.block.height).toBeGreaterThan(0);
      });
    });

    it("should fail when address is invalid", async () => {
      await expect(
        module.listOperations(context, "0xABCDEF0000000000000000000000000000000001", {
          minHeight: 0,
          order: "asc",
        }),
      ).rejects.toThrow("sui: invalid address");
    });
  });

  describe("getBalance", () => {
    it("returns a list regarding address parameter", async () => {
      // When
      const [acc] = await module.getBalance(context, SENDER);

      // Then
      expect(acc.value).toBeGreaterThan(0);
    });

    it("returns 0 when address is not found", async () => {
      const result = await module.getBalance(
        context,
        "0xcafebabe00000000000000000000000000000000000000000000000000000000",
      );

      expect(result).toEqual([{ value: BigInt(0), asset: { type: "native" } }]);
    });
  });

  describe("getLastBlock", () => {
    it("returns the last block", async () => {
      // When
      const result = await module.lastBlock(context);
      // Then
      expect(result.hash).toMatch(/^[1-9A-HJ-NP-Za-km-z]{43,44}$/); // base58
      expect(result.height).toBeGreaterThan(0);
      expect(result.time).toBeInstanceOf(Date);
    });
  });

  describe("getBlockInfo", () => {
    test("getBlockInfo should get block info by id or sequence number", async () => {
      const block = await module.getBlockInfo(context, 164167623);
      expect(block.height).toEqual(164167623);
      expect(block.hash).toEqual("3Q4zW4ieWnNgKLEq6kvVfP35PX2tBDUJERTWYyyz4eyS");
      expect(block.time).toEqual(new Date(1751696298663));
      expect(block.parent?.height).toEqual(164167622);
      expect(block.parent?.hash).toEqual("6VKtVnpxstb968SzSrgYJ7zy5LXgFB6PnNHSJsT8Wr4E");
    });
  });

  describe("getBlock", () => {
    test("getBlock should get block by id or sequence number", async () => {
      const block = await module.getBlock(context, 195177985);
      expect(block.info.height).toEqual(195177985);
      expect(block.info.hash).toEqual("AzoHwjcCXkeiWoBVyWwZcE171zjxochFmcr9eQoNQyYn");
      expect(block.info.time).toEqual(new Date(1759138080141));
      expect(block.info.parent?.height).toEqual(195177984);
      expect(block.info.parent?.hash).toEqual("A15NYkPDyKLZS4Swik7AY2mnLxwFET4kyNV6ChZ8tVJP");
      expect(block.transactions.length).toEqual(12);
      const tx = block.transactions[9];
      const senderOp = tx.operations[0];
      const receipientOp = tx.operations[1];
      expect(tx.hash).toEqual("J3ddkv4TRqr4LviCbA3JyJCji5Kg5BcaBTkd6nMY5WXN");
      expect(tx.feesAsset).toEqual({ type: "native" });
      expect(tx.operations.length).toEqual(2);
      expect(senderOp.address).toEqual(
        "0x2c814ceb68d1cb7168207b16754b1cf57e735685c4e5d87c4f50906edcc57c1c",
      );
      expect(senderOp.peer).toEqual(
        "0xb37b298c9164c28c8aaf989a49416e3c323b67bc2b96a54501b524419ebb4ead",
      );
      expect(senderOp.amount).toEqual(BigInt(-5));
      expect(receipientOp.address).toEqual(
        "0xb37b298c9164c28c8aaf989a49416e3c323b67bc2b96a54501b524419ebb4ead",
      );
      expect(receipientOp.peer).toEqual(
        "0x2c814ceb68d1cb7168207b16754b1cf57e735685c4e5d87c4f50906edcc57c1c",
      );
      expect(receipientOp.amount).toEqual(BigInt(5));
    });
  });

  describe("getValidators", () => {
    it("returns at least a hundred validators with expected fields", async () => {
      const page = await module.getValidators(context);

      expect(page.items).toEqual(expect.any(Array));
      expect(page.items.length).toBeGreaterThanOrEqual(100);

      const v = page.items[0];

      expect(v).toHaveProperty("address");
      expect(v).toHaveProperty("name");
      expect(v).toHaveProperty("description");
      expect(v).toHaveProperty("url");
      expect(v).toHaveProperty("logo");
      expect(v).toHaveProperty("balance");
      expect(v).toHaveProperty("commissionRate");
      expect(v).toHaveProperty("apy");

      // values should not be empty
      expect(typeof v.address).toBe("string");
      expect(v.address.length).toBeGreaterThan(0);
      expect(typeof v.name).toBe("string");
      expect(v.name.length).toBeGreaterThan(0);
      expect(typeof v.description).toBe("string");
      expect((v.description as string).length).toBeGreaterThan(0);
      expect(typeof v.url).toBe("string");
      expect((v.url as string).length).toBeGreaterThan(0);
      expect(typeof v.logo).toBe("string");
      expect((v.logo as string).length).toBeGreaterThan(0);
      expect(v.balance as bigint).toBeGreaterThanOrEqual(0n);
      expect(typeof v.commissionRate).toBe("string");
      expect((v.commissionRate as string).length).toBeGreaterThan(0);
      expect(typeof v.apy).toBe("number");
    });

    // The stake flow preselects this validator and pins it to the top of the list; both silently
    // stop working if it leaves the active set.
    it("includes the default Ledger validator", async () => {
      const page = await module.getValidators(context);

      expect(page.items.map(v => v.address)).toContain(DEFAULT_LEDGER_VALIDATOR);
    });
  });

  describe("getStakes", () => {
    test("returns well-formed stakes for a live delegator", async () => {
      const stakes = await module.getStakes(context, STAKE_DELEGATOR);
      expect(stakes.items.length).toBeGreaterThan(0);
      stakes.items.forEach(stake => {
        expect(stake.uid).toMatch(/0x[0-9a-z]+/);
        expect(stake.address).toMatch(/0x[0-9a-z]+/);
        expect(stake.delegate).toMatch(/0x[0-9a-z]+/);
        expect(stake.state).toMatch(/(activating|active|inactive)/);
        expect(stake.asset).toEqual({ type: "native" });
        expect(stake.amount).toBeGreaterThan(0);
        expect(stake.amountDeposited).toBeGreaterThan(0);
        expect(stake.amountRewarded).toBeGreaterThanOrEqual(0);
        // @ts-expect-error properties are defined
        expect(stake.amount).toEqual(stake.amountDeposited + stake.amountRewarded);
        expect(stake.details).toMatchObject({
          activeEpoch: expect.any(Number),
          requestEpoch: expect.any(Number),
        });
      });
    });
  });
});
