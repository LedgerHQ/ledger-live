import { TokenCurrency } from "@domain/entity-currency-token";
import { buildSubAccounts, mergeSubAccounts } from "./buildSubAccounts";
import { SyncConfig, TokenAccount } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { AssetInfo, Balance } from "@ledgerhq/coin-module-framework/api/types";

describe("buildSubAccounts", () => {
  it("builds sub accounts from asset operations and balances, preserving operations order", async () => {
    const subAccounts = await buildSubAccounts({
      accountId: "accountId",
      allTokenAssetsBalances: [
        {
          value: 20n,
          locked: 5n,
          asset: { type: "token", assetReference: "usdc", assetOwner: "owner" },
        },
        { value: 30n, asset: { type: "token", assetReference: "usdt", assetOwner: "owner" } },
      ],
      syncConfig: { blacklistedTokenIds: [] } as unknown as SyncConfig,
      operations: [
        {
          hash: "tx-hash1",
          extra: {
            assetReference: "usdc",
            assetOwner: "owner",
            ledgerOpType: "OUT",
            assetSenders: ["owner"],
            assetRecipients: ["other"],
          },
        },
        {
          hash: "tx-hash2",
          extra: {
            assetReference: "usdt",
            assetOwner: "owner",
            ledgerOpType: "OUT",
            assetSenders: ["owner"],
            assetRecipients: ["other"],
          },
        },
        {
          hash: "tx-hash3",
          extra: {
            assetReference: "usdc",
            assetOwner: "owner",
            ledgerOpType: "IN",
            assetSenders: ["other"],
            assetRecipients: ["owner"],
          },
        },
        {
          hash: "tx-hash4",
          extra: {
            assetReference: "usdt",
            assetOwner: "owner",
            ledgerOpType: "OUT",
            assetSenders: ["owner"],
            assetRecipients: ["other"],
          },
        },
        {
          senders: ["other-as-parent"],
          recipients: ["owner-as-parent"],
          hash: "tx-hash5",
          extra: { assetReference: "usdt", assetOwner: "owner", ledgerOpType: "IN" },
        },
      ] as any,
      getTokenFromAsset: async asset =>
        asset.type === "token" ? ({ id: asset.assetReference } as TokenCurrency) : undefined,
    });

    expect(subAccounts).toMatchObject([
      {
        id: "accountId+usdc",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "usdc" },
        balance: new BigNumber(20),
        spendableBalance: new BigNumber(15),
        operations: [
          {
            id: "accountId+usdc-tx-hash1-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
          },
          {
            id: "accountId+usdc-tx-hash3-IN",
            type: "IN",
            senders: ["other"],
            recipients: ["owner"],
          },
        ],
        operationsCount: 2,
      },
      {
        id: "accountId+usdt",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "usdt" },
        balance: new BigNumber(30),
        spendableBalance: new BigNumber(30),
        operations: [
          {
            id: "accountId+usdt-tx-hash2-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
          },
          {
            id: "accountId+usdt-tx-hash4-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
          },
          {
            id: "accountId+usdt-tx-hash5-IN",
            type: "IN",
            senders: ["other-as-parent"],
            recipients: ["owner-as-parent"],
          },
        ],
        operationsCount: 3,
      },
    ]);
  });

  it.each([
    [
      "blacklisted tokens",
      {
        blacklistedTokenIds: ["other-token"],
        getTokenFromAsset: async (asset: AssetInfo) =>
          asset.type === "token" ? ({ id: asset.assetReference } as TokenCurrency) : undefined,
      },
    ],
    [
      "unknown tokens",
      {
        blacklistedTokenIds: [],
        getTokenFromAsset: async (asset: AssetInfo) =>
          asset.type === "token" && asset.assetReference !== "other-token"
            ? ({ id: asset.assetReference } as TokenCurrency)
            : undefined,
      },
    ],
  ])("does not build accounts from %s", async (_s, config) => {
    const subAccounts = await buildSubAccounts({
      accountId: "accountId",
      allTokenAssetsBalances: [
        {
          value: 20n,
          locked: 5n,
          asset: { type: "token", assetReference: "usdc", assetOwner: "owner" },
        },
        {
          value: 30n,
          asset: { type: "token", assetReference: "other-token", assetOwner: "owner" },
        },
      ],
      syncConfig: { blacklistedTokenIds: config.blacklistedTokenIds } as unknown as SyncConfig,
      operations: [
        {
          hash: "tx-hash1",
          extra: {
            assetReference: "usdc",
            assetOwner: "owner",
            ledgerOpType: "OUT",
            assetSenders: ["owner"],
            assetRecipients: ["other"],
          },
        },
        {
          hash: "tx-hash2",
          extra: {
            assetReference: "other-token",
            assetOwner: "owner",
            ledgerOpType: "OUT",
            assetSenders: ["owner"],
            assetRecipients: ["other"],
          },
        },
        {
          hash: "tx-hash3",
          extra: {
            assetReference: "usdc",
            assetOwner: "owner",
            ledgerOpType: "IN",
            assetSenders: ["other"],
            assetRecipients: ["owner"],
          },
        },
        {
          hash: "tx-hash4",
          extra: {
            assetReference: "other-token",
            assetOwner: "owner",
            ledgerOpType: "OUT",
            assetSenders: ["owner"],
            assetRecipients: ["other"],
          },
        },
        {
          senders: ["other-as-parent"],
          recipients: ["owner-as-parent"],
          hash: "tx-hash5",
          extra: { assetReference: "other-token", assetOwner: "owner", ledgerOpType: "IN" },
        },
      ] as any,
      getTokenFromAsset: config.getTokenFromAsset,
    });

    expect(subAccounts).toMatchObject([
      {
        id: "accountId+usdc",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "usdc" },
        balance: new BigNumber(20),
        spendableBalance: new BigNumber(15),
        operations: [
          {
            id: "accountId+usdc-tx-hash1-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
          },
          {
            id: "accountId+usdc-tx-hash3-IN",
            type: "IN",
            senders: ["other"],
            recipients: ["owner"],
          },
        ],
        operationsCount: 2,
      },
    ]);
  });

  it("matches operations whose assetReference differs only by case from the balance's (Stacks-shaped case)", async () => {
    const subAccounts = await buildSubAccounts({
      accountId: "accountId",
      allTokenAssetsBalances: [
        { value: 20n, asset: { type: "token", assetReference: "usdc", assetOwner: "owner" } },
      ],
      syncConfig: { blacklistedTokenIds: [] } as unknown as SyncConfig,
      operations: [
        // Uppercased on the operation side, lowercase on the balance side -- must still match.
        {
          hash: "tx-hash1",
          extra: {
            assetReference: "USDC",
            assetOwner: "owner",
            ledgerOpType: "IN",
            assetSenders: ["other"],
            assetRecipients: ["owner"],
          },
        },
      ] as any,
      getTokenFromAsset: async asset =>
        asset.type === "token" ? ({ id: asset.assetReference } as TokenCurrency) : undefined,
    });

    expect(subAccounts[0].operations.map(op => op.id)).toEqual(["accountId+usdc-tx-hash1-IN"]);
  });

  it("keeps operations of references that differ only by case apart with exactAssetMatch (XRPL-shaped case)", async () => {
    const subAccounts = await buildSubAccounts({
      accountId: "accountId",
      allTokenAssetsBalances: [
        { value: 10n, asset: { type: "iou", assetReference: "USD", assetOwner: "issuer" } },
        { value: 20n, asset: { type: "iou", assetReference: "usd", assetOwner: "issuer" } },
      ],
      syncConfig: { blacklistedTokenIds: [] } as unknown as SyncConfig,
      operations: [
        {
          hash: "upperHash",
          extra: { assetReference: "USD", assetOwner: "issuer", ledgerOpType: "IN" },
        },
        {
          hash: "lowerHash",
          extra: { assetReference: "usd", assetOwner: "issuer", ledgerOpType: "IN" },
        },
      ] as any,
      getTokenFromAsset: async asset =>
        "assetReference" in asset ? ({ id: asset.assetReference } as TokenCurrency) : undefined,
      exactAssetMatch: true,
    });

    expect(subAccounts.find(sa => sa.token.id === "USD")?.operations).toMatchObject([
      { hash: "upperHash" },
    ]);
    expect(subAccounts.find(sa => sa.token.id === "usd")?.operations).toMatchObject([
      { hash: "lowerHash" },
    ]);
  });

  it("keeps operations separated by assetOwner when assetReference is otherwise identical", async () => {
    // Identifiers deliberately dash-free: encodeTokenAccountId/encodeOperationId escape "-" in
    // their inputs, which would make asserting on raw id strings fragile here.
    const subAccounts = await buildSubAccounts({
      accountId: "accountId",
      allTokenAssetsBalances: [
        { value: 10n, asset: { type: "token", assetReference: "usdc", assetOwner: "ownerA" } },
        { value: 20n, asset: { type: "token", assetReference: "usdc", assetOwner: "ownerB" } },
      ],
      syncConfig: { blacklistedTokenIds: [] } as unknown as SyncConfig,
      operations: [
        {
          hash: "txHashA",
          extra: {
            assetReference: "usdc",
            assetOwner: "ownerA",
            ledgerOpType: "IN",
            assetSenders: ["other"],
            assetRecipients: ["ownerA"],
          },
        },
        {
          hash: "txHashB",
          extra: {
            assetReference: "usdc",
            assetOwner: "ownerB",
            ledgerOpType: "IN",
            assetSenders: ["other"],
            assetRecipients: ["ownerB"],
          },
        },
      ] as any,
      // Both balances resolve to the same token id (same contract), only assetOwner differs --
      // getTokenFromAsset's own return value can't discriminate them, so this test isolates
      // whether buildSubAccounts routes operations by assetOwner rather than by the resolved token.
      getTokenFromAsset: async asset =>
        asset.type === "token" ? ({ id: `usdc${asset.assetOwner}` } as TokenCurrency) : undefined,
    });

    expect(subAccounts).toHaveLength(2);
    expect(subAccounts.find(sa => sa.token.id === "usdcownerA")?.operations).toMatchObject([
      { hash: "txHashA", senders: ["other"], recipients: ["ownerA"] },
    ]);
    expect(subAccounts.find(sa => sa.token.id === "usdcownerB")?.operations).toMatchObject([
      { hash: "txHashB", senders: ["other"], recipients: ["ownerB"] },
    ]);
  });

  it("falls back to an exact match when either side's assetReference isn't a string", async () => {
    const subAccounts = await buildSubAccounts({
      accountId: "accountId",
      allTokenAssetsBalances: [
        { value: 10n, asset: { type: "token", assetOwner: "owner" } as unknown as AssetInfo },
      ],
      syncConfig: { blacklistedTokenIds: [] } as unknown as SyncConfig,
      operations: [
        { hash: "matches", extra: { assetOwner: "owner", ledgerOpType: "IN" } },
        {
          hash: "does-not-match",
          extra: { assetReference: "some-string", assetOwner: "owner", ledgerOpType: "IN" },
        },
      ] as any,
      getTokenFromAsset: async () => ({ id: "tokenNoRef" }) as TokenCurrency,
    });

    expect(subAccounts[0].operations.map(op => op.id)).toEqual(["accountId+tokenNoRef-matches-IN"]);
  });
});

describe("buildSubAccounts operations repeated in one transaction", () => {
  const usdc: AssetInfo = { type: "token", assetReference: "usdc", assetOwner: "owner" };
  const tokenOperation = (id: string, assetAmount: string) => ({
    id,
    hash: "tx-hash",
    value: new BigNumber(0),
    date: new Date("2024-01-01"),
    extra: { assetReference: "usdc", assetOwner: "owner", ledgerOpType: "OUT", assetAmount },
  });

  const build = (operations: unknown[]) =>
    buildSubAccounts({
      accountId: "accountId",
      allTokenAssetsBalances: [{ value: 5n, asset: usdc }],
      syncConfig: { blacklistedTokenIds: [] } as unknown as SyncConfig,
      operations: operations as never,
      getTokenFromAsset: async () => ({ id: "usdc" }) as TokenCurrency,
    });

  it("keeps the index of a repeated operation, so that its transfers stay distinct", async () => {
    const [subAccount] = await build([
      tokenOperation("accountId-tx-hash-OUT", "10"),
      tokenOperation("accountId-tx-hash-OUT-i1", "20"),
    ]);

    expect(subAccount.operations.map(op => [op.id, op.value.toString()])).toEqual([
      ["accountId+usdc-tx-hash-OUT", "10"],
      ["accountId+usdc-tx-hash-OUT-i1", "20"],
    ]);
  });

  it("keeps both transfers after merging with the stored sub accounts", async () => {
    const fresh = await build([
      tokenOperation("accountId-tx-hash-OUT", "10"),
      tokenOperation("accountId-tx-hash-OUT-i1", "20"),
    ]);
    const stored = await build([tokenOperation("accountId-tx-hash-OUT", "10")]);

    const [merged] = mergeSubAccounts(stored, fresh);

    expect(merged.operations.map(op => op.value.toString()).sort()).toEqual(["10", "20"]);
  });

  it("gives an operation without an index the same id as before", async () => {
    const [subAccount] = await build([tokenOperation("accountId-tx-hash-OUT", "10")]);

    expect(subAccount.operations.map(op => op.id)).toEqual(["accountId+usdc-tx-hash-OUT"]);
  });
});

describe("buildSubAccounts family shapes", () => {
  const balances: Balance[] = [
    { value: 20n, asset: { type: "token", assetReference: "usdc", assetOwner: "owner" } },
    { value: 30n, asset: { type: "token", assetReference: "usdt", assetOwner: "owner" } },
  ];

  const build = (familyShapes?: Record<string, Record<string, unknown>>) =>
    buildSubAccounts({
      accountId: "accountId",
      allTokenAssetsBalances: balances,
      syncConfig: { blacklistedTokenIds: [] } as unknown as SyncConfig,
      operations: [],
      getTokenFromAsset: async asset =>
        asset.type === "token"
          ? ({
              id: `token/${asset.assetReference}`,
              contractAddress: asset.assetReference,
            } as TokenCurrency)
          : undefined,
      familyShapes,
    });

  it("puts the family fields on the sub account they belong to", async () => {
    const subAccounts = await build({ usdc: { state: "frozen" } });

    expect(subAccounts[0]).toMatchObject({ id: expect.any(String), state: "frozen" });
    expect(subAccounts[1]).not.toHaveProperty("state");
  });

  it("leaves the accounts untouched when the family contributes nothing", async () => {
    const subAccounts = await build();

    expect(subAccounts).toHaveLength(2);
    expect(subAccounts[0]).not.toHaveProperty("state");
  });

  it("cannot overwrite a framework field", async () => {
    const subAccounts = await build({ usdc: { id: "hijacked", balance: new BigNumber(999) } });

    expect(subAccounts[0].id).not.toBe("hijacked");
    expect(subAccounts[0].balance).toEqual(new BigNumber(20));
  });

  it("prefers the fields keyed by token id over those keyed by contract address", async () => {
    const subAccounts = await build({ "token/usdt": { state: "frozen" }, usdt: { state: "open" } });

    expect(subAccounts[0]).not.toHaveProperty("state");
    expect(subAccounts[1]).toMatchObject({ state: "frozen" });
  });
});

describe("mergeSubAccounts", () => {
  it("keeps the fields the chain does not report on a sub account it still does", () => {
    const walletOwned = {
      pendingOperations: [{ id: "op-pending", hash: "h9" }],
      swapHistory: [{ operationId: "swap-1" }],
      balanceHistoryCache: { HOUR: { latestDate: 1, balances: [1] } },
      creationDate: new Date("2019-04-01"),
    };
    const stored = [
      { id: "accountId+usdt", token: { id: "usdt" }, operations: [], ...walletOwned },
    ] as unknown as Array<TokenAccount>;
    const fresh = [
      {
        id: "accountId+usdt",
        token: { id: "usdt" },
        operations: [],
        pendingOperations: [],
        swapHistory: [],
        balanceHistoryCache: {},
        creationDate: new Date("2020-01-01"),
      },
    ] as unknown as Array<TokenAccount>;

    expect(mergeSubAccounts(stored, fresh)[0]).toMatchObject(walletOwned);
  });

  it("drops a sub account the chain no longer reports", () => {
    const stored = [
      {
        id: "accountId+ataAddress",
        token: { id: "usdc" },
        balance: new BigNumber(10),
        operations: [],
      },
      { id: "accountId+usdt", token: { id: "usdt" }, balance: new BigNumber(5), operations: [] },
    ] as unknown as Array<TokenAccount>;
    const fresh = [
      { id: "accountId+usdt", token: { id: "usdt" }, balance: new BigNumber(7), operations: [] },
    ] as unknown as Array<TokenAccount>;

    const merged = mergeSubAccounts(stored, fresh);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ id: "accountId+usdt", balance: new BigNumber(7) });
  });

  it("only keeps new sub accounts", () => {
    const oldSubAccounts = [];
    const newSubAccounts = [
      {
        id: "accountId+usdc",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "usdc" },
        balance: new BigNumber(20),
        spendableBalance: new BigNumber(15),
        operations: [
          {
            id: "accountId+usdc-tx-hash1-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
          },
          {
            id: "accountId+usdc-tx-hash3-IN",
            type: "IN",
            senders: ["other"],
            recipients: ["owner"],
          },
        ],
        operationsCount: 2,
      },
      {
        id: "accountId+usdt",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "usdt" },
        balance: new BigNumber(30),
        spendableBalance: new BigNumber(30),
        operations: [
          {
            id: "accountId+usdt-tx-hash2-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
          },
          {
            id: "accountId+usdt-tx-hash4-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
          },
          {
            id: "accountId+usdt-tx-hash5-IN",
            type: "IN",
            senders: ["other-as-parent"],
            recipients: ["owner-as-parent"],
          },
        ],
        operationsCount: 3,
      },
    ] as Array<TokenAccount>;
    const merged = mergeSubAccounts(oldSubAccounts, newSubAccounts);

    expect(merged).toEqual(newSubAccounts);
  });

  it("keeps only what the chain reports, dropping the stored ones it no longer does", () => {
    const oldSubAccounts = [
      {
        id: "accountId+usdc",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "usdc" },
        balance: new BigNumber(20),
        spendableBalance: new BigNumber(15),
        operations: [
          {
            id: "accountId+usdc-tx-hash1-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
          },
          {
            id: "accountId+usdc-tx-hash3-IN",
            type: "IN",
            senders: ["other"],
            recipients: ["owner"],
          },
        ],
        operationsCount: 2,
      },
      {
        id: "accountId+usdt",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "usdt" },
        balance: new BigNumber(30),
        spendableBalance: new BigNumber(30),
        operations: [
          {
            id: "accountId+usdt-tx-hash2-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
          },
          {
            id: "accountId+usdt-tx-hash4-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
          },
          {
            id: "accountId+usdt-tx-hash5-IN",
            type: "IN",
            senders: ["other-as-parent"],
            recipients: ["owner-as-parent"],
          },
        ],
        operationsCount: 3,
      },
    ] as Array<TokenAccount>;
    const newSubAccounts = [
      {
        id: "accountId+other-token",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "other-token" },
        balance: new BigNumber(20),
        spendableBalance: new BigNumber(20),
        operations: [
          {
            id: "accountId+other-token-tx-hash6-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
          },
          {
            id: "accountId+other-token-tx-hash7-IN",
            type: "IN",
            senders: ["other"],
            recipients: ["owner"],
          },
        ],
        operationsCount: 2,
      },
    ] as Array<TokenAccount>;
    const merged = mergeSubAccounts(oldSubAccounts, newSubAccounts);

    expect(merged).toEqual(newSubAccounts);
  });

  it("updates the sub account the chain still reports, and drops the one it does not", () => {
    const oldSubAccounts = [
      {
        id: "accountId+usdc",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "usdc" },
        balance: new BigNumber(20),
        spendableBalance: new BigNumber(15),
        operations: [
          {
            id: "accountId+usdc-tx-hash1-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
            date: new Date("2019-04-01"),
          },
          {
            id: "accountId+usdc-tx-hash3-IN",
            type: "IN",
            senders: ["other"],
            recipients: ["owner"],
            date: new Date("2019-04-02"),
          },
        ],
        operationsCount: 2,
      },
      {
        id: "accountId+usdt",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "usdt" },
        balance: new BigNumber(30),
        spendableBalance: new BigNumber(30),
        operations: [
          {
            id: "accountId+usdt-tx-hash2-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
            date: new Date("2019-04-02"),
          },
          {
            id: "accountId+usdt-tx-hash4-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
            date: new Date("2019-04-02"),
          },
          {
            id: "accountId+usdt-tx-hash5-IN",
            type: "IN",
            senders: ["other-as-parent"],
            recipients: ["owner-as-parent"],
            date: new Date("2019-04-03"),
          },
        ],
        operationsCount: 3,
      },
    ] as Array<TokenAccount>;
    const newSubAccounts = [
      {
        id: "accountId+usdt",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "usdt" },
        balance: new BigNumber(20),
        spendableBalance: new BigNumber(20),
        operations: [
          {
            id: "accountId+usdt-tx-hash6-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
            date: new Date("2019-04-04"),
          },
        ],
        operationsCount: 1,
      },
    ] as Array<TokenAccount>;
    const merged = mergeSubAccounts(oldSubAccounts, newSubAccounts);

    expect(merged).toEqual([
      {
        id: "accountId+usdt",
        type: "TokenAccount",
        parentId: "accountId",
        token: { id: "usdt" },
        balance: new BigNumber(20),
        spendableBalance: new BigNumber(20),
        operations: [
          {
            id: "accountId+usdt-tx-hash6-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
            date: new Date("2019-04-04"),
          },
          {
            id: "accountId+usdt-tx-hash2-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
            date: new Date("2019-04-02"),
          },
          {
            id: "accountId+usdt-tx-hash4-OUT",
            type: "OUT",
            senders: ["owner"],
            recipients: ["other"],
            date: new Date("2019-04-02"),
          },
          {
            id: "accountId+usdt-tx-hash5-IN",
            type: "IN",
            senders: ["other-as-parent"],
            recipients: ["owner-as-parent"],
            date: new Date("2019-04-03"),
          },
        ],
        operationsCount: 4,
      },
    ]);
  });

  it("prevents duplicates when token account ID changes but token.id stays the same", () => {
    const oldSubAccounts = [
      {
        id: "accountId+stellar:USDC-GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
        type: "TokenAccount",
        parentId: "accountId",
        token: {
          id: "stellar/asset/USDC-GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
        },
        balance: new BigNumber(100),
        spendableBalance: new BigNumber(100),
        operations: [
          {
            id: "old-op-1",
            type: "IN",
            senders: ["sender1"],
            recipients: ["owner"],
            date: new Date("2019-01-01"),
          },
          {
            id: "old-op-2",
            type: "OUT",
            senders: ["owner"],
            recipients: ["recipient1"],
            date: new Date("2019-01-02"),
          },
        ],
        operationsCount: 2,
      },
    ] as Array<TokenAccount>;

    const newSubAccounts = [
      {
        id: "accountId+stellar/asset/USDC-GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
        type: "TokenAccount",
        parentId: "accountId",
        token: {
          id: "stellar/asset/USDC-GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
        },
        balance: new BigNumber(150),
        spendableBalance: new BigNumber(150),
        operations: [
          {
            id: "new-op-1",
            type: "IN",
            senders: ["sender2"],
            recipients: ["owner"],
            date: new Date("2019-01-03"),
          },
        ],
        operationsCount: 1,
      },
    ] as Array<TokenAccount>;

    const merged = mergeSubAccounts(oldSubAccounts, newSubAccounts);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({
      token: { id: "stellar/asset/USDC-GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5" },
      balance: new BigNumber(150),
      spendableBalance: new BigNumber(150),
      operationsCount: 3,
    });
    expect(merged[0].operations).toHaveLength(3);
  });

  describe("with an operation-history bound", () => {
    const tokenAccount = (
      id: string,
      operations: Array<{ id: string; date: Date }>,
    ): TokenAccount =>
      ({
        id: `accountId+${id}`,
        type: "TokenAccount",
        parentId: "accountId",
        token: { id },
        balance: new BigNumber(100),
        spendableBalance: new BigNumber(100),
        operations: operations.map(op => ({ ...op, type: "IN", senders: [], recipients: [] })),
        operationsCount: operations.length,
      }) as unknown as TokenAccount;

    it("caps the merged operations to the bound, keeping the newest (mergeOps is newest-first)", () => {
      const oldSubAccounts = [
        tokenAccount("usdc", [
          { id: "old-1", date: new Date("2024-01-01") },
          { id: "old-2", date: new Date("2024-01-02") },
          { id: "old-3", date: new Date("2024-01-03") },
        ]),
      ];
      const newSubAccounts = [
        tokenAccount("usdc", [
          { id: "new-1", date: new Date("2024-01-10") },
          { id: "new-2", date: new Date("2024-01-11") },
        ]),
      ];

      // 5 operations merged, bounded to 2: only the two most recent survive.
      const merged = mergeSubAccounts(oldSubAccounts, newSubAccounts, 2);

      expect(merged[0].operations.map(op => op.id)).toEqual(["new-2", "new-1"]);
      expect(merged[0].operationsCount).toBe(2);
    });

    it("does not shrink the merged operations below the bound when there are fewer than the bound", () => {
      const oldSubAccounts = [
        tokenAccount("usdc", [{ id: "old-1", date: new Date("2024-01-01") }]),
      ];
      const newSubAccounts = [
        tokenAccount("usdc", [{ id: "new-1", date: new Date("2024-01-10") }]),
      ];

      const merged = mergeSubAccounts(oldSubAccounts, newSubAccounts, 10);

      expect(merged[0].operations.map(op => op.id)).toEqual(["new-1", "old-1"]);
      expect(merged[0].operationsCount).toBe(2);
    });

    it("stays stable across repeated merges: the retained count never exceeds the bound", () => {
      // Newest-first, matching mergeOps's own precondition on `existing` -- the real caller always
      // hands it a previously-merged (and, at the very start, freshly-paginated `order: "desc"`)
      // list, never an arbitrarily-ordered one.
      let subAccounts = [
        tokenAccount("usdc", [
          { id: "gen1-b", date: new Date("2024-01-02") },
          { id: "gen1-a", date: new Date("2024-01-01") },
        ]),
      ];

      // Three more "syncs", each contributing new operations -- the parent-level equivalent of
      // this is the dedicated stability test in getAccountShape.test.ts.
      for (const [i, date] of [
        new Date("2024-02-01"),
        new Date("2024-03-01"),
        new Date("2024-04-01"),
      ].entries()) {
        const freshSubAccounts = [tokenAccount("usdc", [{ id: `gen${i + 2}`, date }])];
        subAccounts = mergeSubAccounts(subAccounts, freshSubAccounts, 3);
        expect(subAccounts[0].operations.length).toBeLessThanOrEqual(3);
        expect(subAccounts[0].operationsCount).toBe(subAccounts[0].operations.length);
      }

      // Newest three survive: the two oldest (gen1-a, gen1-b) were dropped first.
      expect(subAccounts[0].operations.map(op => op.id)).toEqual(["gen4", "gen3", "gen2"]);
    });

    it("bounds a brand-new sub account too: the walk overshoots its bound by up to a page", () => {
      // "Already walk-bounded upstream" is not enough. `paginateOperations` returns the whole page
      // that reached the bound rather than splitting a transaction across the boundary, so a walk
      // bounded at N can hand back N plus up to one page -- and all of that overshoot can belong to
      // a single token. Without this, a token first seen on this sync is stored over the bound and
      // only comes back under it on some later sync that happens to merge it.
      const newSubAccounts = [
        tokenAccount("usdc", [
          { id: "op-2", date: new Date("2024-01-02") },
          { id: "op-1", date: new Date("2024-01-01") },
        ]),
      ];

      const merged = mergeSubAccounts([], newSubAccounts, 1);

      expect(merged[0].operations.map(op => op.id)).toEqual(["op-2"]);
      expect(merged[0].operationsCount).toBe(1);
    });

    it("bounds a token first discovered on a later sync, on the path where other tokens are known", () => {
      const oldSubAccounts = [
        tokenAccount("usdc", [{ id: "usdc-1", date: new Date("2024-01-01") }]),
      ];
      const newSubAccounts = [
        tokenAccount("usdc", [{ id: "usdc-1", date: new Date("2024-01-01") }]),
        tokenAccount("dai", [
          { id: "dai-2", date: new Date("2024-01-02") },
          { id: "dai-1", date: new Date("2024-01-01") },
        ]),
      ];

      const merged = mergeSubAccounts(oldSubAccounts, newSubAccounts, 1);

      const dai = merged.find(a => a.token.id === "dai");
      expect(dai?.operations.map(op => op.id)).toEqual(["dai-2"]);
      expect(dai?.operationsCount).toBe(1);
    });

    it("never splits a transaction: a hash group that crosses the bound is kept whole", () => {
      // One transaction can produce several token rows (a swap moving two assets, a batch). Cutting
      // at a row index could keep some of a hash's rows and drop its siblings, and the parent
      // watermark never refetches that transaction — the account would show half of it forever.
      const withHash = (id: string, hash: string, date: Date) => ({ id, hash, date });
      const newSubAccounts = [
        tokenAccount("usdc", [
          withHash("a1", "0xaaa", new Date("2024-01-03")),
          withHash("b1", "0xbbb", new Date("2024-01-02")),
          withHash("b2", "0xbbb", new Date("2024-01-02")),
          withHash("c1", "0xccc", new Date("2024-01-01")),
        ] as any),
      ];

      // A bound of 2 lands inside the 0xbbb group; it is taken whole, overshooting to 3.
      const merged = mergeSubAccounts([], newSubAccounts, 2);

      expect(merged[0].operations.map(op => op.id)).toEqual(["a1", "b1", "b2"]);
      expect(merged[0].operationsCount).toBe(3);
    });

    it("is unbounded when maxOperations is undefined, identical to today's behaviour", () => {
      const oldSubAccounts = [
        tokenAccount("usdc", [{ id: "old-1", date: new Date("2024-01-01") }]),
      ];
      const newSubAccounts = [
        tokenAccount("usdc", [{ id: "new-1", date: new Date("2024-01-10") }]),
      ];

      const mergedWithoutBound = mergeSubAccounts(oldSubAccounts, newSubAccounts);
      const mergedWithUndefinedBound = mergeSubAccounts(oldSubAccounts, newSubAccounts, undefined);

      expect(mergedWithoutBound[0].operations.map(op => op.id)).toEqual(["new-1", "old-1"]);
      expect(mergedWithUndefinedBound[0].operations.map(op => op.id)).toEqual(["new-1", "old-1"]);
    });
  });
});
