// Models for the CLI wallet layer.
// All types are serializable (no BigNumber, no Date, no circular refs).
// NB: these will progressively move to /shared and /domain as the architecture rework lands.

import { z } from "zod";
import { decodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import {
  BigNumberStrSchema,
  DateTimeIsoSchema,
  type BigNumberStr,
} from "@shared/schema-primitives";
import type { OperationType } from "@ledgerhq/types-live";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { UnitSchema, type Unit } from "@domain/entity-currency-unit";
import { parseV1, toV0 } from "../shared/accountDescriptor";
import type { AccountDescriptorV1 } from "../shared/accountDescriptor";

import {
  AccountDescriptorV0Schema as accountDescriptorSchema,
  type AccountDescriptorV0 as AccountDescriptor,
} from "../shared/accountDescriptor/v0";

export { accountDescriptorSchema, type AccountDescriptor };

/**
 * Raw discovery result from the bridge: V1 descriptor and fresh receive address.
 * The session label is assigned downstream (see DiscoveredAccount).
 */
export type DiscoveredAccountRaw = {
  descriptor: AccountDescriptorV1;
  freshAddress: string;
};

/** Labeled discovered account — what commands surface to the user. */
export type DiscoveredAccount = DiscoveredAccountRaw & {
  label: string;
};

// Short form: "{id}:{index}" — e.g. "js:2:bitcoin:xpub...:native_segwit:0"
// id already encodes currencyId, xpub (= seedIdentifier) and derivationMode via decodeAccountId.
export function parseShortAccountDescriptor(short: string): AccountDescriptor {
  const lastColon = short.lastIndexOf(":");
  if (lastColon < 0) {
    throw new Error(`Invalid short account descriptor: "${short}"`);
  }
  const index = Number.parseInt(short.slice(lastColon + 1), 10);
  if (Number.isNaN(index)) {
    throw new TypeError(`Invalid short account descriptor: "${short}"`);
  }
  const id = short.slice(0, lastColon);
  const { currencyId, xpubOrAddress: seedIdentifier, derivationMode } = decodeAccountId(id);
  return { id, currencyId, freshAddress: "", seedIdentifier, derivationMode, index };
}

/**
 * Parse an account descriptor from either the ADR format ("account:2:...", or a legacy "account:1:...") or the legacy V0 short
 * format ("js:2:bitcoin:xpub...:native_segwit:0"). Returns a V0 AccountDescriptor suitable
 * for the bridge layer.
 */
export function parseAccountDescriptor(input: string): AccountDescriptor {
  if (input.startsWith("account:")) {
    return toV0(parseV1(input));
  }
  return parseShortAccountDescriptor(input);
}

export const CurrencyIdSchema = z.string().min(1);
export type CurrencyId = z.infer<typeof CurrencyIdSchema>;

export const OutputFormatSchema = z.enum(["human", "json"]);

export const AccountIdSchema = z.string(); // AccountId: branded type pending

export const OperationTypeSchema = z.string() as z.ZodType<OperationType>; // Typed against the exhaustive live union; runtime bridging ensures validity.

// Flat, fully serializable operation.
// No subOperations / internalOperations recursion — those are flattened at the compatibility layer.
export type SendEvent =
  | { type: "prepared"; recipient: string; amount: string; fees: string }
  | { type: "device-streaming"; progress: number; index: number; total: number }
  | { type: "device-signature-requested" }
  | { type: "device-signature-granted" }
  | { type: "dry-run" }
  | { type: "broadcasted"; txHash: string };

export const TokenInfoSchema = z.object({
  id: z.string(),
  ticker: z.string(),
  name: z.string(),
  contractAddress: z.string(),
  parentCurrencyId: z.string(),
  tokenType: z.string(),
  decimals: z.number().int().nonnegative(),
  unit: UnitSchema,
  delisted: z.boolean().optional(),
});
export type TokenInfo = z.infer<typeof TokenInfoSchema>;

export function tokenUnit(t: TokenCurrency): Unit | undefined {
  return t.units[0];
}

export function toTokenInfo(t: TokenCurrency): TokenInfo {
  const unit = tokenUnit(t);
  if (!unit) {
    throw new Error(`Token ${t.id} has no units; cannot determine decimals`);
  }
  return {
    id: t.id,
    ticker: t.ticker,
    name: t.name,
    contractAddress: t.contractAddress,
    parentCurrencyId: t.parentCurrencyId,
    tokenType: t.tokenType,
    decimals: unit.magnitude,
    unit,
    ...(t.delisted === undefined ? {} : { delisted: t.delisted }),
  };
}

const BalanceBaseSchema = z.object({
  assetId: z.string(),
  balance: BigNumberStrSchema,
});

export const BalanceSchema = z.discriminatedUnion("kind", [
  BalanceBaseSchema.extend({ kind: z.literal("native") }),
  BalanceBaseSchema.extend({ kind: z.literal("token"), token: TokenInfoSchema }),
]);
export type Balance = z.infer<typeof BalanceSchema>;

export type HeldToken = { token: TokenCurrency; balance: BigNumberStr };
export type AccountBalances = { balances: Balance[]; skippedTokenIds: string[] };

export function toAccountBalances(native: Balance, heldTokens: HeldToken[]): AccountBalances {
  const balances = [native];
  const skippedTokenIds: string[] = [];
  for (const { token, balance } of heldTokens) {
    if (tokenUnit(token)) {
      balances.push({ kind: "token", assetId: token.id, balance, token: toTokenInfo(token) });
    } else {
      skippedTokenIds.push(token.id);
    }
  }
  return { balances, skippedTokenIds };
}

export const OperationSchema = z.object({
  id: z.string(),
  hash: z.string(),
  type: OperationTypeSchema,
  value: BigNumberStrSchema,
  fee: BigNumberStrSchema,
  senders: z.array(z.string()),
  recipients: z.array(z.string()),
  blockHeight: z.number().nullable(),
  accountId: AccountIdSchema,
  // assetId: currency or token ID used to format value/fee amounts.
  // For native ops this is the currencyId (e.g. "ethereum"); for token ops it is the token id
  // (e.g. "ethereum/erc20/usd~!underscore!~tether"). Stored explicitly to avoid decoding
  // accountId, which may be a TokenAccount id and cannot be parsed by decodeAccountId.
  assetId: z.string(),
  unit: UnitSchema.optional(),
  date: DateTimeIsoSchema,
  /** Set on internal operations (e.g. ETH contract calls): the id of the parent operation. */
  parentId: z.string().optional(),
});
export type Operation = z.infer<typeof OperationSchema>;
