import { defineCommand, option } from "@bunli/core";
import { z } from "zod";
import { findCryptoCurrencyById, getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { WalletAdapter } from "../wallet";
import { TransactionIntentSchema } from "../wallet/intents";
import { prepareIntentDryRun, signAndBroadcastIntent } from "../wallet/sign-and-broadcast";
import { WalletCliDeviceError } from "../device/wallet-cli-device-error";
import { WALLET_CLI_DMK_DEVICE_ID } from "../device/register-dmk-transport";
import { getManagerAppNameForCurrencyId } from "../session/bridge-device-session";
import { networkOfV0 } from "../shared/accountDescriptor";
import { createCommandOutput } from "../output";
import {
  trackSendCompleted,
  trackSendFailed,
  trackSendRejected,
  trackSendStarted,
  type SendAssetClass,
} from "../analytics/send-analytics";
import {
  accountOption,
  deviceTimeoutOption,
  outputOption,
  resolveAccountArg,
  resolveAccountDescriptor,
  resolveOutputFormat,
} from "./inputs";
import { commandDescription } from "./registry";

type SendFlags = {
  account?: string;
  to: string;
  amount: string;
  "fee-per-byte"?: string;
  rbf?: boolean;
  mode?: string;
  validator?: string;
  "stake-account"?: string;
  memo?: string;
  "destination-tag"?: number;
  data?: string;
  "dry-run": boolean;
  output?: "human" | "json";
};

type IntentBuilder = (flags: SendFlags) => unknown;

const INTENT_BUILDERS: Record<string, IntentBuilder> = {
  bitcoin: flags => ({
    family: "bitcoin",
    recipient: flags.to,
    amount: flags.amount,
    feePerByte: flags["fee-per-byte"],
    rbf: flags.rbf,
  }),
  evm: flags => ({
    family: "evm",
    recipient: flags.to,
    amount: flags.amount,
    data: flags.data,
  }),
  solana: flags => ({
    family: "solana",
    recipient: flags.to,
    amount: flags.amount,
    mode: flags.mode,
    validator: flags.validator,
    stakeAccount: flags["stake-account"],
    memo: flags.memo,
  }),
  xrp: flags => ({
    family: "xrp",
    recipient: flags.to,
    amount: flags.amount,
    destinationTag: flags["destination-tag"],
  }),
};

function sendErrorCode(error: unknown): string {
  if (error instanceof WalletCliDeviceError) {
    return error.state.code;
  }
  if (error instanceof Error) {
    return error.name;
  }
  return "unknown";
}

function buildIntentData(currencyId: string, flags: SendFlags) {
  const { family } = getCryptoCurrencyById(currencyId);
  if (flags["destination-tag"] !== undefined && family !== "xrp") {
    throw new Error("--destination-tag is only supported for XRP accounts");
  }
  const builder = INTENT_BUILDERS[family];
  if (!builder) {
    throw new Error(
      `Unsupported family: ${family}. Supported: ${Object.keys(INTENT_BUILDERS).join(", ")}`,
    );
  }
  return builder(flags);
}

/**
 * Best-effort native/token classification for analytics: ids that resolve to a known
 * crypto-currency are treated as native sends, anything else as a token send.
 */
function classifySendAssetClass(currencyId: string): SendAssetClass {
  return findCryptoCurrencyById(currencyId) ? "native" : "token";
}

export default defineCommand({
  name: "send",
  description: commandDescription("send"),
  options: {
    account: accountOption,
    to: option(z.string().min(1, "Recipient address is required (--to <address>)"), {
      description: "Recipient address",
      short: "t",
    }),
    amount: option(
      z.string().min(1, "Amount is required (--amount '<value> <TICKER>', e.g. '0.01 ETH')"),
      {
        description: "Amount including ticker, e.g. '0.001 BTC', '0.01 ETH', '0.4 USDT'",
      },
    ),
    "fee-per-byte": option(z.string().min(1).optional(), {
      description: "Fee per byte in satoshis (Bitcoin only)",
    }),
    rbf: option(z.boolean().optional(), {
      description: "Enable Replace-By-Fee (Bitcoin only)",
      argumentKind: "flag",
    }),
    mode: option(z.string().min(1).optional(), {
      description:
        "Transaction mode for Solana: send, stake.createAccount, stake.delegate, stake.undelegate, stake.withdraw",
    }),
    validator: option(z.string().min(1).optional(), {
      description: "Validator address (Solana staking only)",
    }),
    "stake-account": option(z.string().min(1).optional(), {
      description: "Stake account address (Solana staking only)",
    }),
    memo: option(z.string().min(1).optional(), {
      description: "Memo (Solana only)",
    }),
    "destination-tag": option(
      z.preprocess(
        value => (typeof value === "string" && value.trim() === "" ? Number.NaN : value),
        z.coerce.number().int().min(0).max(4_294_967_295).optional(),
      ),
      {
        description: "XRPL destination tag (XRP only; unsigned 32-bit integer)",
      },
    ),
    data: option(
      z
        .string()
        .regex(
          /^0x([0-9a-fA-F]{2})*$/,
          "data must be 0x-prefixed hex with an even number of digits",
        )
        .optional(),
      {
        description: "EVM calldata as 0x-prefixed hex (e.g. 0xd0e30db0)",
      },
    ),
    "dry-run": option(z.boolean().default(false), {
      description: "Prepare and validate transaction but do not sign or broadcast",
      argumentKind: "flag",
    }),
    output: outputOption,
    "device-timeout": deviceTimeoutOption,
  },
  handler: async ({ flags, positional }) => {
    const ctx = { command: "send", network: "", account: "" };
    const output = resolveOutputFormat(flags.output);
    const wallet = new WalletAdapter();
    const dryRun = flags["dry-run"];
    const out = createCommandOutput(output, ctx);

    await out.run(async () => {
      const descriptor = await resolveAccountDescriptor(
        resolveAccountArg(flags.account, positional),
      );
      ctx.network = networkOfV0(descriptor);
      ctx.account = descriptor.id;
      const managerAppName = getManagerAppNameForCurrencyId(descriptor.currencyId);
      const assetClass = classifySendAssetClass(descriptor.currencyId);

      trackSendStarted({ network: ctx.network, assetClass, dryRun });

      try {
        // Build the TransactionIntent based on the currency family
        const intentData = buildIntentData(descriptor.currencyId, flags as SendFlags);

        // Intent schema parse may throw (ZodError) — out.run catches it in json mode
        const intent = TransactionIntentSchema.parse(intentData);

        if (dryRun) {
          // The helper only prepares/validates; `send` owns the terminal envelope (json: dry-run
          // envelope, human: prepared transaction lines).
          const prepared = await prepareIntentDryRun({ wallet, descriptor, intent, out });
          out.sendDryRun(prepared);
          return;
        }
        const { deviceModelId } = await signAndBroadcastIntent({
          wallet,
          descriptor,
          intent,
          deviceId: WALLET_CLI_DMK_DEVICE_ID,
          managerAppName,
          deviceTimeoutMs: flags["device-timeout"],
          out,
        });
        // The helper streams progress but no longer emits the final envelope; `send`'s result IS the
        // send, so it emits its own terminal envelope here (json: success envelope, human: no-op).
        out.sendComplete();
        trackSendCompleted({
          network: ctx.network,
          assetClass,
          amount: flags.amount,
          device: deviceModelId,
        });
      } catch (error) {
        if (error instanceof WalletCliDeviceError && error.state.code === "rejected") {
          trackSendRejected({ network: ctx.network, device: error.state.deviceModelId });
        } else {
          trackSendFailed({
            errorCode: sendErrorCode(error),
            errorName: error instanceof Error ? error.name : "unknown",
          });
        }
        throw error;
      }
    });
  },
});
