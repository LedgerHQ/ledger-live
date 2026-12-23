import { randomBytes } from "node:crypto";
import { Address } from "@multiversx/sdk-core";
import type { MultiversXDelegation } from "@ledgerhq/coin-multiversx/types";
import {
  advanceToEpoch,
  callContract,
  fundAccount,
  simulatorGet,
  simulatorPost,
} from "./chainSimulator";
import { toEvenHex } from "./helpers";

const DELEGATION_MANAGER = "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqylllslmq6y6";
const DELEGATION_ENABLE_EPOCH = 1;
const MIN_CREATION_DEPOSIT = 1250n * 10n ** 18n;
const OWNER_FUNDING = (MIN_CREATION_DEPOSIT + 50n * 10n ** 18n).toString();
export const SERVICE_FEE = 1000n;
// Contract config UnBondPeriodInEpochs, and the simulator's 20 rounds of 6 s per epoch.
export const UNBOND_PERIOD_IN_EPOCHS = 3;
const SECONDS_PER_EPOCH = 120;

interface GatewayNetworkStatus {
  data: { status: { erd_epoch_number: number } };
}
interface GatewayInitialWallets {
  data: { stakeWallets: { address: { bech32: string } }[] };
}
interface VmQueryResponse {
  data?: { data?: { returnData?: string[] | null; returnCode?: string } };
}

export function toBigInt(base64: string): bigint {
  const hex = Buffer.from(base64, "base64").toString("hex");

  return hex ? BigInt(`0x${hex}`) : 0n;
}

export function toBech32(base64: string): string {
  return Address.newFromHex(Buffer.from(base64, "base64").toString("hex")).toBech32();
}

function toPubkeyHex(bech32: string): string {
  return Address.newFromBech32(bech32).toHex();
}

export async function getCurrentEpoch(): Promise<number> {
  const res = await simulatorGet<GatewayNetworkStatus>("/network/status/4294967295");
  if (!res) throw new Error("cannot read the current epoch");

  return res.data.status.erd_epoch_number;
}

// Returns null when the contract refuses the query, e.g. for an address that never delegated.
async function queryContract(
  contract: string,
  funcName: string,
  args: string[] = [],
): Promise<string[] | null> {
  const res = await simulatorPost<VmQueryResponse>("/vm-values/query", {
    scAddress: contract,
    funcName,
    args,
  });

  const result = res.data?.data;
  if (result?.returnCode === "user error") return null;
  if (result?.returnCode !== "ok") throw new Error(`${funcName} failed: ${JSON.stringify(res)}`);

  return result.returnData ?? [];
}

async function queryNumbers(
  contract: string,
  funcName: string,
  args?: string[],
): Promise<bigint[] | null> {
  const returnData = await queryContract(contract, funcName, args);

  return returnData?.map(toBigInt) ?? null;
}

/**
 * Returns the address of a new provider with a merged genesis validator, so it earns real rewards.
 * Same steps as the simulator's own `examples/staking/staking.py`.
 */
export async function createDelegationContract(): Promise<string> {
  await advanceToEpoch(DELEGATION_ENABLE_EPOCH);

  const owner = Address.newFromHex(randomBytes(32).toString("hex")).toBech32();
  await fundAccount(owner, OWNER_FUNDING);
  const unlimitedCap = 0n;

  await callContract({
    sender: owner,
    receiver: DELEGATION_MANAGER,
    value: MIN_CREATION_DEPOSIT,
    gasLimit: 65_000_000,
    data: `createNewDelegationContract@${toEvenHex(unlimitedCap)}@${toEvenHex(SERVICE_FEE)}`,
  });

  const addresses = await queryContract(DELEGATION_MANAGER, "getAllContractAddresses");
  const created = addresses?.at(-1);
  if (!created) throw new Error("createNewDelegationContract created no contract");
  const contract = toBech32(created);

  const wallets = await simulatorGet<GatewayInitialWallets>("/simulator/initial-wallets");
  const validatorOwner = wallets?.data.stakeWallets[0]?.address.bech32;
  if (!validatorOwner) throw new Error(`no genesis validator: ${JSON.stringify(wallets)}`);

  await callContract({
    sender: owner,
    receiver: contract,
    value: 0n,
    gasLimit: 65_000_000,
    data: `whitelistForMerge@${toPubkeyHex(validatorOwner)}`,
  });

  await callContract({
    sender: validatorOwner,
    receiver: DELEGATION_MANAGER,
    value: 0n,
    gasLimit: 510_000_000,
    data: `mergeValidatorToDelegationWithWhitelist@${toPubkeyHex(contract)}`,
  });

  return contract;
}

/** The account's positions in the delegation API's shape; empty if it never delegated. */
export async function getDelegations(
  contract: string,
  address: string,
): Promise<MultiversXDelegation[]> {
  const delegator = [toPubkeyHex(address)];

  const [activeStake, rewards, undelegated, unbondable] = await Promise.all([
    queryNumbers(contract, "getUserActiveStake", delegator),
    queryNumbers(contract, "getClaimableRewards", delegator),
    queryNumbers(contract, "getUserUnDelegatedList", delegator),
    queryNumbers(contract, "getUserUnBondable", delegator),
  ]);

  const hasStakeAnswers = activeStake && rewards;
  const hasUnbondingAnswers = undelegated && unbondable;
  if (!hasStakeAnswers || !hasUnbondingAnswers) return [];

  const userUndelegatedList = [];

  for (let i = 0; i < undelegated.length; i += 2) {
    const remainingEpochs = Number(undelegated[i + 1] ?? 0n);

    userUndelegatedList.push({
      amount: undelegated[i].toString(),
      seconds: remainingEpochs * SECONDS_PER_EPOCH,
    });
  }

  return [
    {
      address,
      contract,
      userActiveStake: (activeStake[0] ?? 0n).toString(),
      claimableRewards: (rewards[0] ?? 0n).toString(),
      userUnBondable: (unbondable[0] ?? 0n).toString(),
      userUndelegatedList,
    },
  ];
}

export async function getTotalActiveStake(contract: string): Promise<string> {
  const totals = await queryNumbers(contract, "getTotalActiveStake");

  return (totals?.[0] ?? 0n).toString();
}
