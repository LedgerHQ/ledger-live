import { TransactionIntent } from "@ledgerhq/coin-module-framework/api/index";
import type { CosmosCoinConfig } from "../../config";
import { CosmosAPI } from "../../network/Cosmos";
import { craftTransaction, CosmosCraftedTransaction } from "./craftTransaction";

const sendIntent = {
  intentType: "transaction",
  type: "send",
  sender: "cosmos1w2q5xd8nhylu4vj28vpzfgag7msfxf0vx88wfq",
  recipient: "cosmos1recipient",
  amount: 1000000n,
  asset: { type: "native" },
} as unknown as TransactionIntent;

const config = { denom: "uatom" } as CosmosCoinConfig;

const makeApi = (accountNumber = "7") =>
  ({
    getAccount: jest.fn().mockResolvedValue({
      accountNumber,
      sequence: 3,
      pubKeyType: "/cosmos.crypto.secp256k1.PubKey",
      pubKey: "",
    }),
    getNodeInfo: jest.fn().mockResolvedValue({
      default_node_info: { network: "cosmoshub-4" },
    }),
  }) as unknown as CosmosAPI;

describe("logic/transaction/craftTransaction", () => {
  it("crafts a send payload with proto MsgSend, fee, sequence and chain id", async () => {
    const api = makeApi();

    const crafted = await craftTransaction(config, api, "cosmos", sendIntent, {
      value: 500n,
      parameters: { gasLimit: "200000" },
    });
    const payload = JSON.parse(crafted.transaction) as CosmosCraftedTransaction;

    expect(payload.protoMsgs).toHaveLength(1);
    expect(payload.protoMsgs[0].typeUrl).toBe("/cosmos.bank.v1beta1.MsgSend");
    expect(payload.sequence).toBe("3");
    expect(payload.accountNumber).toBe("7");
    expect(payload.gasLimit).toBe("200000");
    expect(payload.feeAmount).toEqual([{ denom: "uatom", amount: "500" }]);
    expect(payload.chainId).toBe("cosmoshub-4");
    expect(payload.signable.length).toBeGreaterThan(0);
  });

  it("signs an account number above 2^53 exactly", async () => {
    // VERONA (Cosmos SDK 0.55) numbers new accounts from 2^63; makeSignDoc in @cosmjs/amino < 0.39
    // threw "Input not in int53 range" for them.
    const api = makeApi("9223372036978232597");

    const crafted = await craftTransaction(config, api, "cosmos", sendIntent, {
      value: 500n,
      parameters: { gasLimit: "200000" },
    });
    const payload = JSON.parse(crafted.transaction) as CosmosCraftedTransaction;
    const signDoc = JSON.parse(Buffer.from(payload.signable, "base64").toString("utf8"));

    expect(payload.accountNumber).toBe("9223372036978232597");
    expect(signDoc.account_number).toBe("9223372036978232597");
    expect(signDoc.sequence).toBe("3");
  });

  it.each(["18446744073709551616", "-1", "1e21", ""])(
    "rejects the invalid account number %p",
    async accountNumber => {
      await expect(
        craftTransaction(config, makeApi(accountNumber), "cosmos", sendIntent, {
          value: 500n,
          parameters: { gasLimit: "200000" },
        }),
      ).rejects.toThrow("invalid account number");
    },
  );

  it("crafts a delegate staking transaction with a MsgDelegate proto message", async () => {
    const api = makeApi();

    const delegateIntent = {
      intentType: "staking",
      type: "delegate",
      mode: "delegate",
      sender: "cosmos1w2q5xd8nhylu4vj28vpzfgag7msfxf0vx88wfq",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "cosmosvaloper1validator",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    const crafted = await craftTransaction(config, api, "cosmos", delegateIntent, {
      value: 500n,
      parameters: { gasLimit: "250000" },
    });
    const payload = JSON.parse(crafted.transaction) as CosmosCraftedTransaction;

    expect(payload.protoMsgs).toHaveLength(1);
    expect(payload.protoMsgs[0].typeUrl).toContain("MsgDelegate");
  });

  it("throws when customFees carries no gas limit", async () => {
    const api = makeApi();

    await expect(
      craftTransaction(config, api, "cosmos", sendIntent, { value: 500n }),
    ).rejects.toThrow("missing gas limit");
  });

  it("rejects an unsupported staking mode", async () => {
    const api = makeApi();

    const withdrawIntent = {
      intentType: "staking",
      mode: "withdraw",
      sender: "cosmos1w2q5xd8nhylu4vj28vpzfgag7msfxf0vx88wfq",
      recipient: "",
      amount: 0n,
      valAddress: "cosmosvaloper1validator",
      asset: { type: "native" },
    } as unknown as TransactionIntent;

    await expect(craftTransaction(config, api, "cosmos", withdrawIntent)).rejects.toThrow(
      "unsupported staking mode",
    );
  });

  it("throws on an invalid sender address before hitting the network", async () => {
    const api = makeApi();
    const badSender = { ...sendIntent, sender: "cosmos1invalid" } as unknown as TransactionIntent;

    await expect(
      craftTransaction(config, api, "cosmos", badSender, {
        value: 500n,
        parameters: { gasLimit: "200000" },
      }),
    ).rejects.toThrow("invalid sender address");
    expect(api.getAccount).not.toHaveBeenCalled();
  });
});

describe("logic/transaction/craftTransaction memo", () => {
  const craft = async (memo: unknown) => {
    const intent = { ...sendIntent, memo } as unknown as TransactionIntent;
    const crafted = await craftTransaction(config, makeApi(), "cosmos", intent, {
      value: 500n,
      parameters: { gasLimit: "200000" },
    });
    const payload = JSON.parse(crafted.transaction) as CosmosCraftedTransaction;
    const signDoc = JSON.parse(Buffer.from(payload.signable, "base64").toString("utf-8"));
    return { payload, signDoc };
  };

  it("carries the memo in the payload and in the document the device signs", async () => {
    const { payload, signDoc } = await craft({ type: "string", kind: "text", value: "invoice 42" });

    expect(payload.memo).toBe("invoice 42");
    expect(signDoc.memo).toBe("invoice 42");
  });

  it("signs an empty memo when the intent has none", async () => {
    const { payload, signDoc } = await craft({ type: "none" });

    expect(payload.memo).toBe("");
    expect(signDoc.memo).toBe("");
  });
});

describe("logic/transaction/craftTransaction staking memo", () => {
  const stakingIntent = (memo?: unknown) =>
    ({
      intentType: "staking",
      type: "delegate",
      mode: "delegate",
      sender: "cosmos1w2q5xd8nhylu4vj28vpzfgag7msfxf0vx88wfq",
      recipient: "",
      amount: 1_000_000n,
      valAddress: "cosmosvaloper1validator",
      asset: { type: "native" },
      ...(memo ? { memo } : {}),
    }) as unknown as TransactionIntent;

  const craft = async (intent: TransactionIntent) => {
    const crafted = await craftTransaction(config, makeApi(), "cosmos", intent, {
      value: 500n,
      parameters: { gasLimit: "250000" },
    });
    const payload = JSON.parse(crafted.transaction) as CosmosCraftedTransaction;
    const signDoc = JSON.parse(Buffer.from(payload.signable, "base64").toString("utf-8"));
    return { payload, signDoc };
  };

  it("puts the Ledger Live memo in the payload and in the document the device signs", async () => {
    const { payload, signDoc } = await craft(stakingIntent());

    expect(payload.memo).toBe("Ledger Live");
    expect(signDoc.memo).toBe("Ledger Live");
  });

  it("keeps the memo the user typed", async () => {
    const { payload, signDoc } = await craft(
      stakingIntent({ type: "string", kind: "text", value: "my memo" }),
    );

    expect(payload.memo).toBe("my memo");
    expect(signDoc.memo).toBe("my memo");
  });
});
