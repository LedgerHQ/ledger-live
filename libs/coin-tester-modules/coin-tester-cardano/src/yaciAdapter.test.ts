import { HashType } from "@ledgerhq/coin-cardano/api/api-types";
import {
  findStakeDeRegistration,
  findStakeRegistration,
  findVoteDelegation,
} from "@ledgerhq/coin-cardano/logic";
import {
  formatDRepId,
  parseDRepId,
  voteTargetFromBackend,
} from "@ledgerhq/coin-cardano/logic/voteTarget";
import { utils as TyphonUtils } from "@stricahq/typhonjs";
import {
  toApiDelegation,
  toApiDRep,
  toApiTransaction,
  toCertificates,
  toLatestBlock,
  toProtocolParams,
  type StakeHistory,
  type YaciAccount,
  type YaciDelegationVote,
  type YaciDRep,
  type YaciParams,
  type YaciStakeEvent,
  type YaciTxMeta,
  type YaciTxUtxos,
} from "./yaciAdapter";

// A real devnet base address (captured from yaci-devkit boot) — carries a payment credential.
const ADDR =
  "addr_test1qryvgass5dsrf2kxl3vgfz76uhp83kv5lagzcp29tcana68ca5aqa6swlq6llfamln09tal7n5kvt4275ckwedpt4v7q48uhex";

// Live /epochs/latest/parameters values (yaci-devkit@0.10.6).
const PARAMS: YaciParams = {
  min_fee_a: 44,
  min_fee_b: 155381,
  key_deposit: "2000000",
  coins_per_utxo_size: "4310",
  collateral_percent: 150,
  price_step: 0.0000721,
  price_mem: 0.0577,
  max_tx_size: 16384,
  max_val_size: "5000",
  min_fee_ref_script_cost_per_byte: 15,
};

const vote = (
  position: YaciStakeEvent,
  drep_type: YaciDelegationVote["drep_type"],
  drep_hash: string | null = null,
): YaciDelegationVote => ({ ...position, cred_type: "ADDR_KEYHASH", drep_type, drep_hash });

describe("yaciAdapter", () => {
  it("toLatestBlock maps height → blockHeight", () => {
    expect(toLatestBlock({ height: 169 })).toEqual({ blockHeight: 169 });
  });

  it("toProtocolParams maps the live numeric params and keeps a languageView", () => {
    const p = toProtocolParams(PARAMS);
    expect(p.minFeeA).toBe("44");
    expect(p.minFeeB).toBe("155381");
    expect(p.stakeKeyDeposit).toBe("2000000");
    expect(p.utxoCostPerByte).toBe("4310");
    expect(p.lovelacePerUtxoWord).toBe("34480"); // 4310 × 8
    expect(p.maxTxSize).toBe("16384");
    expect(p.maxValueSize).toBe("5000");
    expect(p.collateralPercent).toBe("150");
    expect(p.minFeeRefScriptCostPerByte).toBe("15");
    // languageView (Plutus cost models) comes from the fixture — present, not translated from Yaci.
    expect(p.languageView).toBeDefined();
  });

  describe("toApiDelegation", () => {
    const STAKE = "stake_test1u...";
    const OTHER_STAKE = "stake_test1other...";
    const DREP_HASH = "a0".repeat(28);
    const NO_HISTORY: StakeHistory = { registrations: [], deregistrations: [], votes: [] };
    const account = (pool_id: string | null = null): YaciAccount => ({
      stake_address: STAKE,
      controlled_amount: 10_000_000_000,
      withdrawable_amount: 1234,
      pool_id,
    });
    const at = (slot: number, tx_index = 0, cert_index = 0, address = STAKE): YaciStakeEvent => ({
      address,
      slot,
      tx_index,
      cert_index,
      tx_hash: `${slot}-${tx_index}`,
      credential: "deadbeef",
      credential_type: "ADDR_KEYHASH",
      type: "REG_CERT",
      deposit: 2_000_000,
    });
    const delegation = (history: StakeHistory, pool: string | null = null) =>
      toApiDelegation(account(pool), STAKE, "deadbeef", "2000000", history);

    it("returns null when the account is absent", () => {
      expect(toApiDelegation(null, STAKE, "deadbeef", "2000000", NO_HISTORY)).toBeNull();
    });

    it("reports an unregistered stake key, ignoring other stake keys' registrations", () => {
      const d = delegation({ ...NO_HISTORY, registrations: [at(5, 0, 0, OTHER_STAKE)] })!;
      expect(d.status).toBe(false);
      expect(d.poolInfo).toBeUndefined();
      expect(d.dRepInfo).toBeUndefined();
      expect(d.stake).toBe("10000000000");
      expect(d.rewardsAvailable).toBe("1234");
      expect(d.deposit).toBe("2000000");
      expect(d.stakeHex).toBe("deadbeef");
    });

    it("reports a stake key registered without a pool as registered and not delegated", () => {
      const d = delegation({ ...NO_HISTORY, registrations: [at(5)] })!;
      expect(d.status).toBe(true);
      expect(d.poolInfo).toBeUndefined();
      expect(d.dRepInfo).toBeUndefined();
    });

    it("reports the pool of a registered stake key", () => {
      const d = delegation({ ...NO_HISTORY, registrations: [at(5)] }, "pool1abcdef")!;
      expect(d.poolInfo?.poolId).toBe("pool1abcdef");
    });

    it.each<[string, YaciDelegationVote, string]>([
      ["a key DRep", vote(at(6), "ADDR_KEYHASH", DREP_HASH), `22${DREP_HASH}`],
      ["a script DRep", vote(at(6), "SCRIPTHASH", DREP_HASH), `23${DREP_HASH}`],
      ["Always Abstain", vote(at(6), "ABSTAIN"), "2"],
      ["Always No Confidence", vote(at(6), "NO_CONFIDENCE"), "3"],
    ])("reports a vote delegation to %s in the backend's code", (_name, voteEvent, hex) => {
      const d = delegation({ ...NO_HISTORY, registrations: [at(5)], votes: [voteEvent] })!;
      expect(d.dRepInfo).toEqual({ hex });
    });

    it("keeps the last vote delegation, ordered by slot, then transaction, then certificate", () => {
      const d = delegation({
        ...NO_HISTORY,
        registrations: [at(5)],
        votes: [
          vote(at(7, 0, 3), "ABSTAIN"),
          vote(at(7, 1, 0), "NO_CONFIDENCE"),
          vote(at(6, 4, 9), "ADDR_KEYHASH", DREP_HASH),
        ],
      })!;
      expect(d.dRepInfo).toEqual({ hex: "3" });
    });

    it("keeps a registration and a vote delegation made in the same transaction", () => {
      const d = delegation({
        ...NO_HISTORY,
        registrations: [at(5, 2, 0)],
        votes: [vote(at(5, 2, 1), "ABSTAIN")],
      })!;
      expect(d.status).toBe(true);
      expect(d.dRepInfo).toEqual({ hex: "2" });
    });

    it("drops the pool and vote delegation of a deregistered stake key", () => {
      const d = delegation(
        {
          registrations: [at(5)],
          deregistrations: [at(8)],
          votes: [vote(at(6), "ABSTAIN")],
        },
        "pool1abcdef",
      )!;
      expect(d.status).toBe(false);
      expect(d.poolInfo).toBeUndefined();
      expect(d.dRepInfo).toBeUndefined();
    });

    it("drops a vote delegation made before the stake key was registered again", () => {
      const d = delegation({
        registrations: [at(5), at(9)],
        deregistrations: [at(8)],
        votes: [vote(at(6), "ABSTAIN")],
      })!;
      expect(d.status).toBe(true);
      expect(d.dRepInfo).toBeUndefined();
    });
  });

  describe("toCertificates", () => {
    const NETWORK_ID = 0;
    const STAKE = "stake_test1urj40zgr2gy4788kl54h6x3gu0pukq5lfr8nflufpg5dzas324ywz";
    const STAKE_HASH = "e557890352095f1cf6fd2b7d1a28e3c3cb029f48cf34ff890a28d176";
    const DREP_HASH = "a0f1aa7dca95017c11e7e373aebcf0c4568cf47ec12b94f8eb5bba8b";
    const TX = "ab".repeat(32);
    const OTHER_TX = "cd".repeat(32);
    const NO_HISTORY: StakeHistory = { registrations: [], deregistrations: [], votes: [] };

    const stakeEvent = (type: string, cert_index = 0, tx_hash = TX): YaciStakeEvent => ({
      address: STAKE,
      slot: 10,
      tx_index: 0,
      cert_index,
      tx_hash,
      credential: STAKE_HASH,
      credential_type: "ADDR_KEYHASH",
      type,
      deposit: type.startsWith("STAKE_") ? null : 2_000_000,
    });
    const voteEvent = (
      drep_type: YaciDelegationVote["drep_type"],
      drep_hash: string | null = null,
      cert_index = 0,
      tx_hash = TX,
    ): YaciDelegationVote => ({
      address: STAKE,
      slot: 10,
      tx_index: 0,
      cert_index,
      tx_hash,
      credential: STAKE_HASH,
      cred_type: "ADDR_KEYHASH",
      drep_type,
      drep_hash,
    });

    const asTransaction = (certificate: ReturnType<typeof toCertificates>) =>
      toApiTransaction(
        { hash: TX, inputs: [], outputs: [] },
        { tx_hash: TX, block_height: 1 },
        "0",
        undefined,
        certificate,
      );

    it("reports a stake key registration and a vote delegation made in the same transaction", () => {
      const certificates = toCertificates(TX, {
        ...NO_HISTORY,
        registrations: [stakeEvent("REG_CERT", 0)],
        votes: [voteEvent("ADDR_KEYHASH", DREP_HASH, 1)],
      });

      const rewardAddressHex = `e0${STAKE_HASH}`;
      expect(certificates.stakeRegsConway).toEqual([
        { index: 0, stakeHex: rewardAddressHex, deposit: "2000000" },
      ]);
      expect(certificates.voteDelegations).toEqual([
        { index: 1, stakeHex: rewardAddressHex, dRepHex: `22${DREP_HASH}` },
      ]);
      // The sync recognises both as the account's own.
      const tx = asTransaction(certificates);
      expect(findStakeRegistration(tx, STAKE_HASH, NETWORK_ID, "2000000")).toBe("2000000");
      expect(findVoteDelegation(tx, STAKE_HASH, NETWORK_ID)?.voteTarget).toEqual({
        type: "drep",
        dRepId: formatDRepId({ type: "keyHash", hash: DREP_HASH }),
      });
    });

    it.each<[string, YaciDelegationVote, string]>([
      ["Always Abstain", voteEvent("ABSTAIN"), "2"],
      ["Always No Confidence", voteEvent("NO_CONFIDENCE"), "3"],
      ["a script DRep", voteEvent("SCRIPTHASH", DREP_HASH), `23${DREP_HASH}`],
    ])("reports a vote delegation to %s in the backend's code", (_name, event, dRepHex) => {
      const certificates = toCertificates(TX, { ...NO_HISTORY, votes: [event] });
      expect(certificates.voteDelegations).toEqual([
        { index: 0, stakeHex: `e0${STAKE_HASH}`, dRepHex },
      ]);
    });

    it("reports a Conway stake key deregistration with its refund", () => {
      const certificates = toCertificates(TX, {
        ...NO_HISTORY,
        deregistrations: [stakeEvent("UNREG_CERT")],
      });
      expect(certificates.stakeDeRegsConway).toEqual([
        { index: 0, stakeHex: `e0${STAKE_HASH}`, deposit: "2000000" },
      ]);
      const tx = asTransaction(certificates);
      expect(findStakeDeRegistration(tx, STAKE_HASH, NETWORK_ID, "2000000")).toBe("2000000");
    });

    it("reports Shelley stake key certificates by their credential", () => {
      const certificates = toCertificates(TX, {
        ...NO_HISTORY,
        registrations: [stakeEvent("STAKE_REGISTRATION")],
        deregistrations: [stakeEvent("STAKE_DEREGISTRATION", 1)],
      });
      const stakeCredential = { key: STAKE_HASH, type: HashType.ADDRESS };
      expect(certificates.stakeRegistrations).toEqual([{ index: 0, stakeCredential }]);
      expect(certificates.stakeDeRegistrations).toEqual([{ index: 1, stakeCredential }]);
      expect(certificates.stakeRegsConway).toEqual([]);
    });

    it("skips a combined Conway certificate instead of reading it as a Shelley one", () => {
      const certificates = toCertificates(TX, {
        ...NO_HISTORY,
        registrations: [stakeEvent("VOTE_REG_DELEG_CERT")],
      });
      expect(certificates.stakeRegistrations).toEqual([]);
      expect(certificates.stakeRegsConway).toEqual([]);
    });

    it("reports only the certificates of the given transaction", () => {
      const certificates = toCertificates(TX, {
        registrations: [stakeEvent("REG_CERT", 0, OTHER_TX)],
        deregistrations: [],
        votes: [voteEvent("ABSTAIN", null, 0, OTHER_TX)],
      });
      expect(certificates.stakeRegsConway).toEqual([]);
      expect(certificates.voteDelegations).toEqual([]);
    });
  });

  describe("toApiDRep", () => {
    const DREP: YaciDRep = {
      drep_id: "drep1y2s0r2nae22szlq3ul3h8t4u7rz9dr850mqjh98caddm4zchgkzrn",
      drep_hash: "a0f1aa7dca95017c11e7e373aebcf0c4568cf47ec12b94f8eb5bba8b",
      drep_type: "ADDR_KEYHASH",
      deposit: 500000000,
      status: "ACTIVE",
    };

    it("maps a registered DRep to the CIP-129 payload its ID encodes", () => {
      const dRep = toApiDRep(DREP);
      expect(dRep.hex).toBe(`22${DREP.drep_hash}`);
      expect(formatDRepId(parseDRepId(DREP.drep_id))).toBe(DREP.drep_id);
      expect(voteTargetFromBackend(dRep.hex)).toEqual({ type: "drep", dRepId: DREP.drep_id });
      expect(dRep.deposit).toBe("500000000");
      expect(dRep.retired).toBeNull();
    });

    it("marks a retired DRep", () => {
      expect(toApiDRep({ ...DREP, status: "RETIRED" }).retired).not.toBeNull();
    });
  });

  it("toApiTransaction maps a native-ADA utxo set (no tokens, empty certs)", () => {
    const utxos: YaciTxUtxos = {
      hash: "6d36c0e2f304a5c27b85b3f04e95fc015566d35aef5f061c17c70e3e8b9ee508",
      inputs: [],
      outputs: [
        {
          tx_hash: "6d36c0e2f304a5c27b85b3f04e95fc015566d35aef5f061c17c70e3e8b9ee508",
          output_index: 0,
          address: ADDR,
          amount: [
            { unit: "lovelace", policy_id: "", asset_name: "lovelace", quantity: "10000000000" },
          ],
        },
      ],
    };
    const meta: YaciTxMeta = { tx_hash: utxos.hash, block_height: 28, block_time: 1700000000 };
    const tx = toApiTransaction(utxos, meta);

    expect(tx.hash).toBe(utxos.hash);
    expect(tx.blockHeight).toBe(28);
    expect(tx.timestamp).toBe("2023-11-14T22:13:20.000Z");
    expect(tx.outputs).toHaveLength(1);
    expect(tx.outputs[0].address).toBe(TyphonUtils.getAddressFromString(ADDR).getHex());
    expect(tx.outputs[0].value).toBe("10000000000");
    expect(tx.outputs[0].tokens).toEqual([]);
    expect(tx.outputs[0].paymentKey).toMatch(/^[0-9a-f]{56}$/); // payment credential hex
    expect(tx.certificate.stakeDelegations).toEqual([]);
  });

  it("toApiTransaction splits native tokens out of the lovelace amount", () => {
    const utxos: YaciTxUtxos = {
      hash: "ab".repeat(32),
      inputs: [
        {
          tx_hash: "cd".repeat(32),
          output_index: 1,
          address: ADDR,
          amount: [
            { unit: "lovelace", policy_id: "", asset_name: "lovelace", quantity: "5000000" },
            // unit = policyId(56 hex) + assetNameHex — the canonical Blockfrost form.
            {
              unit: `${"1234".repeat(14)}4d59`,
              policy_id: "1234".repeat(14),
              asset_name: "4d59",
              quantity: "42",
            },
          ],
        },
      ],
      outputs: [],
    };
    const tx = toApiTransaction(utxos, { tx_hash: utxos.hash, block_height: 1 });
    // No block time: the epoch-0 date, still a valid date.
    expect(tx.timestamp).toBe("1970-01-01T00:00:00.000Z");
    expect(tx.inputs[0].txId).toBe("cd".repeat(32));
    expect(tx.inputs[0].index).toBe(1);
    expect(tx.inputs[0].value).toBe("5000000");
    expect(tx.inputs[0].tokens).toEqual([
      { policyId: "1234".repeat(14), assetName: "4d59", value: "42" },
    ]);
  });
});
