import { buildTransaction } from "@ledgerhq/coin-cardano/buildTransaction";
import { getCardanoAccountFixture } from "@ledgerhq/coin-cardano/fixtures/accounts";
import { getProtocolParamsFixture } from "@ledgerhq/coin-cardano/fixtures/protocolParams";
import {
  getBaseAddress,
  getBipPath,
  getCredentialKey,
  getExtendedPublicKeyFromHex,
} from "@ledgerhq/coin-cardano/logic";
import {
  ABSTAIN_VOTE_TARGET,
  NO_CONFIDENCE_VOTE_TARGET,
  type VoteTarget,
} from "@ledgerhq/coin-cardano/logic/voteTarget";
import { getNetworkParameters } from "@ledgerhq/coin-cardano/networks";
import typhonSerializer from "@ledgerhq/coin-cardano/typhonSerializer";
import type { CardanoAccount, CardanoDelegation } from "@ledgerhq/coin-cardano/types";
import * as cbors from "@stricahq/cbors";
import BigNumber from "bignumber.js";
import { Buffer } from "buffer";
import { buildLegacySigner, buildSigner } from "./signer";

const PATH = "1852'/1815'/0'/0/0";

describe("software cardano signer", () => {
  it("derives a deterministic mainnet base address + raw 32-byte payment pubkey", async () => {
    const signer = await buildSigner();
    const { address, publicKey } = await signer.getAddress(PATH, 1);

    expect(address.startsWith("addr1")).toBe(true);
    expect(publicKey).toHaveLength(64); // 32 bytes, hex
    // deterministic across runs
    const again = await (await buildSigner()).getAddress(PATH, 1);
    expect(again.address).toBe(address);
  });

  it("derives a testnet address for networkId 0", async () => {
    const { address } = await (await buildSigner()).getAddress(PATH, 0);
    expect(address.startsWith("addr_test1")).toBe(true);
  });

  it("produces a 64-byte ed25519 signature over the tx body", async () => {
    const signer = await buildSigner();
    const unsignedTx = cbors.Encoder.encode([new Map(), new Map(), true, null]).toString("hex");

    const signature = await signer.signTransaction(PATH, unsignedTx);

    expect(signature).toHaveLength(128); // 64 bytes, hex
    expect(Buffer.from(signature, "hex")).toHaveLength(64);
  });
});

const voteTransaction = (voteTarget: VoteTarget) =>
  ({
    family: "cardano",
    recipient: "",
    amount: new BigNumber(0),
    mode: "voteDelegate",
    poolId: undefined,
    protocolParams: getProtocolParamsFixture(),
    voteTarget,
  }) as const;

describe("legacy cardano signer", () => {
  const NETWORK_ID = 0;
  const KEY_DREP_ID = "drep1ygg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg42v5vz";
  const REGISTERED: Partial<CardanoDelegation> = {
    status: true,
    deposit: "2000000",
    rewards: new BigNumber(0),
  };

  // A coin-cardano account built on the tester's own keys, so the signer owns every path it sees.
  async function testerAccount(delegation: Partial<CardanoDelegation> | undefined) {
    const signer = await buildLegacySigner();
    const { publicKeyHex, chainCodeHex } = await signer.getPublicKey("1852'/1815'/0'");
    const xpub = `${publicKeyHex}${chainCodeHex}`;
    const accountKey = getExtendedPublicKeyFromHex(xpub);
    const credential = (chain: 0 | 1 | 2) =>
      getCredentialKey(accountKey, getBipPath({ account: 0, chain, index: 0 }));
    const external = { ...credential(0), isUsed: true };
    const address = getBaseAddress({
      networkId: NETWORK_ID,
      paymentCred: external,
      stakeCred: credential(2),
    });

    const fixture = getCardanoAccountFixture({
      delegation,
      utxos: [
        {
          hash: "e807160f59455ffc011e6d0a48c0922645797707b8520788f176ca21f2b49561",
          index: 0,
          address: address.getHex(),
          amount: new BigNumber(100e6),
          tokens: [],
          paymentCredential: external,
        },
      ],
    });
    const account: CardanoAccount = {
      ...fixture,
      xpub,
      cardanoResources: {
        ...fixture.cardanoResources,
        externalCredentials: [{ ...external, isUsed: true }],
        internalCredentials: [{ ...credential(1), isUsed: false }],
      },
    };
    return { signer, account, accountKey };
  }

  it.each<[string, Partial<CardanoDelegation> | undefined, VoteTarget]>([
    ["a DRep on an unregistered stake key", undefined, { type: "drep", dRepId: KEY_DREP_ID }],
    ["Always Abstain on a registered stake key", REGISTERED, ABSTAIN_VOTE_TARGET],
    ["Always No Confidence on a registered stake key", REGISTERED, NO_CONFIDENCE_VOTE_TARGET],
  ])(
    "signs the same body coin-cardano built for a vote to %s, with the payment and stake keys",
    async (_name, delegation, voteTarget) => {
      const { signer, account, accountKey } = await testerAccount(delegation);
      const unsigned = await buildTransaction(account, voteTransaction(voteTarget));

      const { txHashHex, witnesses } = await signer.sign({
        transaction: typhonSerializer(unsigned, account.index),
        networkParams: getNetworkParameters("cardano_testnet"),
      });

      const bodyHash = unsigned.getTransactionHash();
      expect(txHashHex).toBe(bodyHash.toString("hex"));
      // [purpose, coin, account, chain, index]: chain 0 is the payment key, chain 2 the stake key.
      expect(witnesses.map(w => w.path[3]).sort()).toEqual([0, 2]);
      witnesses.forEach(({ path, witnessSignatureHex }) => {
        const publicKey = accountKey.derive(path[3]).derive(path[4]).toPublicKey();
        expect(publicKey.verify(Buffer.from(witnessSignatureHex, "hex"), bodyHash)).toBe(true);
      });
    },
  );

  it("refuses a transaction with auxiliary data", async () => {
    const signer = await buildLegacySigner();
    await expect(
      signer.sign({
        transaction: {
          inputs: [],
          outputs: [],
          certificates: [],
          withdrawals: [],
          fee: "0",
          auxiliaryData: "00".repeat(32),
        },
        networkParams: getNetworkParameters("cardano_testnet"),
      }),
    ).rejects.toThrow("auxiliary data");
  });

  it("refuses an input without a key path", async () => {
    const signer = await buildLegacySigner();
    await expect(
      signer.sign({
        transaction: {
          inputs: [{ txHashHex: "cd".repeat(32), outputIndex: 0, path: null }],
          outputs: [],
          certificates: [],
          withdrawals: [],
          fee: "0",
          auxiliaryData: null,
        },
        networkParams: getNetworkParameters("cardano_testnet"),
      }),
    ).rejects.toThrow("input without a key path");
  });

  it("reports an app version that shows CIP-129 DRep IDs", async () => {
    const version = await (await buildLegacySigner()).getAppVersion();
    expect([version.major, version.minor, version.patch]).toEqual([8, 0, 11]);
  });
});
