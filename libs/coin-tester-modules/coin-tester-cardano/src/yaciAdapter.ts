// Pure translators: Yaci Store (Blockfrost-compatible) JSON → the Strica `/v1/*` shapes coin-cardano
// consumes (`@ledgerhq/coin-cardano/api/api-types`). Side-effect-free, so they unit-test offline.
// Field maps checked against the yaci-store 2.0.7 source (yaci-devkit 0.12.0).
import {
  HashType,
  type APIDelegation,
  type APIDRep,
  type APILatestBlock,
  type APITransaction,
  type TransactionCertificates,
} from "@ledgerhq/coin-cardano/api/api-types";
import { getProtocolParamsFixture } from "@ledgerhq/coin-cardano/fixtures/protocolParams";
import { extractPaymentKeyFromAddress } from "@ledgerhq/coin-cardano/utils";
import type { ProtocolParams } from "@ledgerhq/coin-cardano/types";
import { utils as TyphonUtils } from "@stricahq/typhonjs";

const LOVELACE = "lovelace";

// ---- Yaci Store response shapes (the subset we read) -------------------------------------------
export type YaciBlock = { height: number };

export type YaciParams = {
  min_fee_a: number;
  min_fee_b: number;
  key_deposit: string;
  coins_per_utxo_size: string;
  collateral_percent: number;
  price_step: number;
  price_mem: number;
  max_tx_size: number;
  max_val_size: string;
  min_fee_ref_script_cost_per_byte: number;
};

export type YaciAccount = {
  stake_address: string;
  controlled_amount: number | string;
  withdrawable_amount: number | string;
  pool_id: string | null;
};

type YaciAmount = { unit: string; policy_id: string; asset_name: string; quantity: string };
export type YaciTxIO = {
  tx_hash: string;
  output_index: number;
  address: string;
  amount: YaciAmount[];
};
export type YaciTxUtxos = { hash: string; inputs: YaciTxIO[]; outputs: YaciTxIO[] };
export type YaciTxMeta = { tx_hash: string; block_height: number; block_time?: number };

// ---- #1 block/latest ---------------------------------------------------------------------------
export function toLatestBlock(block: YaciBlock): APILatestBlock {
  return { blockHeight: block.height };
}

// ---- #3 network/info (protocol params) ---------------------------------------------------------
// Override the fixture's numeric params with the devnet's live values; keep its `languageView`
// (Plutus cost models) as-is — the tester does plain sends + staking, no Plutus, so it is unused.
export function toProtocolParams(p: YaciParams): ProtocolParams {
  return {
    ...getProtocolParamsFixture(),
    minFeeA: String(p.min_fee_a),
    minFeeB: String(p.min_fee_b),
    stakeKeyDeposit: String(p.key_deposit),
    utxoCostPerByte: String(p.coins_per_utxo_size),
    lovelacePerUtxoWord: String(BigInt(p.coins_per_utxo_size) * 8n), // legacy word = byte × 8
    collateralPercent: String(p.collateral_percent),
    priceSteps: String(p.price_step),
    priceMem: String(p.price_mem),
    maxTxSize: String(p.max_tx_size),
    maxValueSize: String(p.max_val_size),
    minFeeRefScriptCostPerByte: String(p.min_fee_ref_script_cost_per_byte),
  };
}

// ---- #4 delegation -----------------------------------------------------------------------------
/** Position of an on-chain event: certificate indices restart in every transaction. */
type ChainPosition = { slot: number; tx_index: number; cert_index: number };

type YaciCredentialType = "ADDR_KEYHASH" | "SCRIPTHASH";

/** A certificate event: `address` is the stake address the certificate names. */
type YaciCertificateEvent = ChainPosition & {
  address: string;
  tx_hash: string;
  credential: string;
};

/**
 * A /stake/registrations or /stake/deregistrations entry. REG_CERT and UNREG_CERT are the Conway
 * certificates, which carry their deposit; the Shelley ones use the protocol deposit.
 */
export type YaciStakeEvent = YaciCertificateEvent & {
  credential_type: YaciCredentialType;
  type: string;
  deposit: number | null;
};

export type YaciDRepType = YaciCredentialType | "ABSTAIN" | "NO_CONFIDENCE";

/** A /governance/delegation-votes entry. */
export type YaciDelegationVote = YaciCertificateEvent & {
  cred_type: YaciCredentialType;
  drep_type: YaciDRepType;
  drep_hash: string | null;
};

const isAfter = (a: ChainPosition, b: ChainPosition): boolean =>
  a.slot !== b.slot
    ? a.slot > b.slot
    : a.tx_index !== b.tx_index
      ? a.tx_index > b.tx_index
      : a.cert_index > b.cert_index;

function latest<T extends ChainPosition>(events: T[]): T | undefined {
  return events.reduce<T | undefined>(
    (last, event) => (last === undefined || isAfter(event, last) ? event : last),
    undefined,
  );
}

// CIP-129 header bytes of a DRep ID: 0x22 for a key hash, 0x23 for a script hash.
const DREP_KEY_HEADER = "22";
const DREP_SCRIPT_HEADER = "23";
// The backend's codes for the two predefined vote targets.
const ABSTAIN_DREP_HEX = "2";
const NO_CONFIDENCE_DREP_HEX = "3";

function toDRepHex(type: YaciDRepType, hash: string | null): string {
  switch (type) {
    case "ABSTAIN":
      return ABSTAIN_DREP_HEX;
    case "NO_CONFIDENCE":
      return NO_CONFIDENCE_DREP_HEX;
    case "ADDR_KEYHASH":
      return `${DREP_KEY_HEADER}${hash}`;
    case "SCRIPTHASH":
      return `${DREP_SCRIPT_HEADER}${hash}`;
  }
}

export type StakeHistory = {
  registrations: YaciStakeEvent[];
  deregistrations: YaciStakeEvent[];
  votes: YaciDelegationVote[];
};

// `status` means "stake key registered", as every coin-cardano consumer reads it: a vote delegation
// registers the key without a pool. The store's account view cannot tell a registered key from an
// unregistered one, so registration comes from the stake key's own certificate history. A pool or
// a vote delegation only counts while the key stays registered.
export function toApiDelegation(
  account: YaciAccount | null,
  stakeAddress: string,
  stakeHex: string,
  keyDeposit: string,
  history: StakeHistory,
): APIDelegation | null {
  if (!account) return null;
  const own = <T extends { address: string }>(events: T[]) =>
    events.filter(event => event.address === stakeAddress);
  const registration = latest(own(history.registrations));
  const deregistration = latest(own(history.deregistrations));
  const registered =
    registration !== undefined &&
    (deregistration === undefined || isAfter(registration, deregistration));
  const vote = registered ? latest(own(history.votes)) : undefined;
  const currentVote = vote && registration && isAfter(vote, registration) ? vote : undefined;
  const poolId = registered ? (account.pool_id ?? undefined) : undefined;

  return {
    status: registered,
    deposit: keyDeposit,
    stakeHex,
    stake: String(account.controlled_amount),
    rewardsAvailable: String(account.withdrawable_amount),
    rewardsWithdrawn: "0",
    poolInfo: poolId ? { poolId, name: undefined, ticker: undefined } : undefined,
    dRepInfo: currentVote && { hex: toDRepHex(currentVote.drep_type, currentVote.drep_hash) },
  };
}

// ---- #5 DRep list ------------------------------------------------------------------------------
/** A /governance-state/dreps entry. */
export type YaciDRep = {
  drep_id: string;
  drep_hash: string;
  drep_type: "ADDR_KEYHASH" | "SCRIPTHASH";
  deposit: number | string;
  status: string;
};

// The store keeps no last-activity epoch nor retirement time: a retired DRep gets the epoch-0 date,
// which only marks it retired.
export function toApiDRep(dRep: YaciDRep): APIDRep {
  return {
    hex: toDRepHex(dRep.drep_type, dRep.drep_hash),
    deposit: String(dRep.deposit),
    eActive: 0,
    active: null,
    retired: dRep.status === "RETIRED" ? new Date(0).toISOString() : null,
    registered: null,
    meta: null,
  };
}

// ---- #2 transaction (per-tx inputs/outputs) ----------------------------------------------------
const POLICY_ID_HEX_LEN = 56; // 28-byte policy id

function splitAmount(amount: YaciAmount[]): {
  value: string;
  tokens: APITransaction["outputs"][number]["tokens"];
} {
  let value = "0";
  const tokens: APITransaction["outputs"][number]["tokens"] = [];
  for (const a of amount) {
    if (a.unit === LOVELACE) {
      value = a.quantity;
      continue;
    }
    // Derive policyId/assetName from the canonical Blockfrost `unit` (policyId + assetNameHex) rather
    // than the separate fields — `unit` is what getBalance's asset id concatenation must round-trip to.
    tokens.push({
      policyId: a.unit.slice(0, POLICY_ID_HEX_LEN),
      assetName: a.unit.slice(POLICY_ID_HEX_LEN),
      value: a.quantity,
    });
  }
  return { value, tokens };
}

// The backend serves addresses as hex: the legacy sync stores them in the UTXOs it later spends.
function toOutput(io: YaciTxIO): APITransaction["outputs"][number] {
  const { value, tokens } = splitAmount(io.amount);
  return {
    address: TyphonUtils.getAddressFromString(io.address).getHex(),
    value,
    paymentKey: extractPaymentKeyFromAddress(io.address),
    tokens,
  };
}

function toInput(io: YaciTxIO): APITransaction["inputs"][number] {
  return { ...toOutput(io), txId: io.tx_hash, index: io.output_index };
}

const emptyCertificates = (): TransactionCertificates => ({
  stakeRegistrations: [],
  stakeDeRegistrations: [],
  stakeDelegations: [],
  stakeRegsConway: [],
  stakeDeRegsConway: [],
  voteDelegations: [],
});

const REWARD_ADDRESS_KEY_HEADER = 0xe0;
const REWARD_ADDRESS_SCRIPT_HEADER = 0xf0;
const TESTNET_STAKE_PREFIX = "stake_test";
const CONWAY_REGISTRATION = "REG_CERT";
const CONWAY_DEREGISTRATION = "UNREG_CERT";
const SHELLEY_REGISTRATION = "STAKE_REGISTRATION";
const SHELLEY_DEREGISTRATION = "STAKE_DEREGISTRATION";

const hashTypeOf = (type: YaciCredentialType): HashType =>
  type === "SCRIPTHASH" ? HashType.SCRIPT : HashType.ADDRESS;

// The backend names a Conway certificate's stake credential by its reward address (header + hash).
function rewardAddressHex(event: YaciCertificateEvent, type: YaciCredentialType): string {
  const networkId = event.address.startsWith(TESTNET_STAKE_PREFIX) ? 0 : 1;
  const header =
    (type === "SCRIPTHASH" ? REWARD_ADDRESS_SCRIPT_HEADER : REWARD_ADDRESS_KEY_HEADER) | networkId;
  return `${header.toString(16).padStart(2, "0")}${event.credential}`;
}

/**
 * The certificates of transaction `txHash`, in the backend's shape, from the stake history: stake
 * (de)registrations in both eras and vote delegations. The store keeps no transaction CBOR, so a
 * certificate the history does not hold, such as a pool delegation, is not reported.
 */
export function toCertificates(txHash: string, history: StakeHistory): TransactionCertificates {
  const certificates = emptyCertificates();
  const inTx = <T extends YaciCertificateEvent>(events: T[]) =>
    events.filter(event => event.tx_hash === txHash);

  // Combined Conway certificates (a registration with a delegation) are skipped: the wallet never
  // builds them, and mapping one as a Shelley certificate would lose its deposit.
  for (const event of [...inTx(history.registrations), ...inTx(history.deregistrations)]) {
    const index = event.cert_index;
    const stakeHex = () => rewardAddressHex(event, event.credential_type);
    const stakeCredential = { key: event.credential, type: hashTypeOf(event.credential_type) };
    const deposit = String(event.deposit);
    switch (event.type) {
      case CONWAY_REGISTRATION:
        certificates.stakeRegsConway?.push({ index, stakeHex: stakeHex(), deposit });
        break;
      case CONWAY_DEREGISTRATION:
        certificates.stakeDeRegsConway?.push({ index, stakeHex: stakeHex(), deposit });
        break;
      case SHELLEY_REGISTRATION:
        certificates.stakeRegistrations.push({ index, stakeCredential });
        break;
      case SHELLEY_DEREGISTRATION:
        certificates.stakeDeRegistrations.push({ index, stakeCredential });
        break;
    }
  }
  for (const vote of inTx(history.votes)) {
    certificates.voteDelegations?.push({
      index: vote.cert_index,
      stakeHex: rewardAddressHex(vote, vote.cred_type),
      dRepHex: toDRepHex(vote.drep_type, vote.drep_hash),
    });
  }
  return certificates;
}

// Yaci /txs/{hash}/metadata entry (Blockfrost-compatible: label + decoded json_metadata).
export type YaciMetadatum = { label: string | number; json_metadata: unknown };

// Map Yaci tx metadata → the Strica `metadata` shape coin-cardano reads (getMemoFromTx finds label
// "674" and JSON.parses `value`). Returns undefined when the tx carries no metadata.
function toMetadata(hash: string, metadata?: YaciMetadatum[]): APITransaction["metadata"] {
  if (!metadata?.length) return undefined;
  return {
    hash,
    data: metadata.map(m => ({ label: String(m.label), value: JSON.stringify(m.json_metadata) })),
  };
}

// Assemble an APITransaction from Yaci's tx-utxos, tx metadata and certificates. `block_time` is in
// seconds; the backend sends an ISO date, and a transaction without one gets the epoch-0 date.
export function toApiTransaction(
  utxos: YaciTxUtxos,
  meta: YaciTxMeta,
  fees = "0",
  metadata?: YaciMetadatum[],
  certificate: TransactionCertificates = emptyCertificates(),
): APITransaction {
  return {
    hash: utxos.hash,
    fees,
    timestamp: new Date((meta.block_time ?? 0) * 1000).toISOString(),
    blockHeight: meta.block_height,
    inputs: utxos.inputs.map(toInput),
    outputs: utxos.outputs.map(toOutput),
    certificate,
    metadata: toMetadata(utxos.hash, metadata),
  };
}
