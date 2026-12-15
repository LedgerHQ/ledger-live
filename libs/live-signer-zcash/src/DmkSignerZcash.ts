import type {
  ZcashAppConfig,
  ZcashAddress,
  ZcashViewKey,
  ZcashTrustedInput,
  ZcashShieldedAddress,
  ZcashSigner,
  ZcashSignature,
  SignerTransactionLike,
  BitcoinCreateTransactionLike,
  PcztTransaction,
  SignPcztTransactionResult,
} from "./types";
import { lastValueFrom, type Observable } from "rxjs";
import {
  OUTPUT_ACCOUNT_REFUSED_ERROR_CODE,
  OUTPUT_ACCOUNT_REFUSED_ERROR_TAG,
  UNSUPPORTED_OUTPUT_ACCOUNT_ERROR_CODE,
  UNSUPPORTED_OUTPUT_ACCOUNT_ERROR_TAG,
  UNSUPPORTED_V6_TRANSACTION_ERROR_CODE,
  UNSUPPORTED_V6_TRANSACTION_ERROR_TAG,
  UnsupportedV6SourceTransaction,
  UNSUPPORTED_V7_TRANSACTION_ERROR_CODE,
  UNSUPPORTED_V7_TRANSACTION_ERROR_TAG,
  UnsupportedV7SourceTransaction,
  USER_ADDRESS_REFUSED_ERROR_CODE,
  USER_ADDRESS_REFUSED_ERROR_TAG,
  UserAddressRefusedOnDevice,
  UserRefusedOnDevice,
  ZcashOutputAccountNotSupported,
  ZcashOutputAccountRefused,
} from "./errors";
import {
  DeviceActionStatus,
  type DeviceActionState,
  type DeviceManagementKit,
} from "@ledgerhq/device-management-kit";
import {
  SignerZcashBuilder,
  type GetAddressDAError,
  type GetFullViewingKeyDAError,
  type GetShieldedAddressDAError,
  type SignerZcash,
  type LegacyCreateTransactionArg,
  type LegacyTransaction,
  type SignPcztTransactionDAError,
  type SignTransactionDAError,
  type SignTransactionDAOutput,
} from "@ledgerhq/device-signer-kit-zcash";

type ZcashGetAddressResult = {
  publicKey: Uint8Array;
  address: string;
  chainCode: Uint8Array;
};

type ZcashGetFullViewingKeyResult = {
  mode: "ufvk" | "orchardFvk";
  fullViewingKey: string | Uint8Array;
};

/** Hardened coin types of the Zcash apps: 133' on mainnet, 1' on the test networks. */
const ZCASH_COIN_TYPES = new Set(["133'", "1'"]);

/** Mask clearing ZIP-202's fOverwintered bit, leaving the transaction version. */
const OVERWINTERED_FLAG_MASK = 0x7fffffff;

/** First version whose shielded bundles live outside `extraData` (NU5 / V5). */
const FIRST_BUNDLE_CARRYING_VERSION = 5;

function transactionVersion(version: Uint8Array): number {
  if (version.length < 4) return 0;
  const view = new DataView(version.buffer, version.byteOffset, version.byteLength);
  return view.getUint32(0, true) & OVERWINTERED_FLAG_MASK;
}

function safeDescribe(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

export class DmkSignerZcash implements ZcashSigner {
  private readonly signer: SignerZcash;

  constructor(dmk: DeviceManagementKit, sessionId: string) {
    this.signer = new SignerZcashBuilder({ dmk, sessionId }).build();
  }

  private mapError<E extends { _tag: string }>(error: E): Error {
    // A task can also reject with an untagged value, down to a primitive, so
    // nothing here may assume an object shape (LIVE-35215).
    const details: { errorCode?: unknown; _tag?: unknown; message?: unknown } =
      typeof error === "object" && error !== null ? error : {};

    if (details.errorCode === "6985") {
      return new UserRefusedOnDevice();
    }
    if (
      details.errorCode === UNSUPPORTED_V6_TRANSACTION_ERROR_CODE ||
      details._tag === UNSUPPORTED_V6_TRANSACTION_ERROR_TAG
    ) {
      // The signer kit already phrased the condition and named the installed app
      // version, so its message is surfaced as it is: the `_tag` branch below would
      // otherwise report a bare "UnsupportedV6TransactionError", as opaque as the
      // "ZcashAppCommandError" this case used to end up as (LIVE-35358).
      return new UnsupportedV6SourceTransaction(
        typeof details.message === "string" && details.message.length > 0
          ? details.message
          : undefined,
      );
    }
    if (
      details.errorCode === UNSUPPORTED_V7_TRANSACTION_ERROR_CODE ||
      details._tag === UNSUPPORTED_V7_TRANSACTION_ERROR_TAG
    ) {
      return new UnsupportedV7SourceTransaction();
    }
    if (
      details.errorCode === USER_ADDRESS_REFUSED_ERROR_CODE ||
      details._tag === USER_ADDRESS_REFUSED_ERROR_TAG
    ) {
      return new UserAddressRefusedOnDevice(
        typeof details.message === "string" && details.message.length > 0
          ? details.message
          : undefined,
      );
    }
    if (
      details.errorCode === UNSUPPORTED_OUTPUT_ACCOUNT_ERROR_CODE ||
      details._tag === UNSUPPORTED_OUTPUT_ACCOUNT_ERROR_TAG
    ) {
      return new ZcashOutputAccountNotSupported(
        typeof details.message === "string" && details.message.length > 0
          ? details.message
          : undefined,
      );
    }
    if (
      details.errorCode === OUTPUT_ACCOUNT_REFUSED_ERROR_CODE ||
      details._tag === OUTPUT_ACCOUNT_REFUSED_ERROR_TAG
    ) {
      return new ZcashOutputAccountRefused(
        typeof details.message === "string" && details.message.length > 0
          ? details.message
          : undefined,
      );
    }
    if (typeof details._tag === "string" && details._tag.length > 0) {
      return new Error(details._tag);
    }
    if (error instanceof Error) return error;
    return new Error(`Untagged device action error: ${safeDescribe(error)}`);
  }

  private mapResult<T, E extends { _tag: string }>(state: DeviceActionState<T, E, unknown>): T {
    switch (state.status) {
      case DeviceActionStatus.Completed:
        return state.output;
      case DeviceActionStatus.Error:
        throw this.mapError(state.error);
      case DeviceActionStatus.Stopped:
      case DeviceActionStatus.NotStarted:
      case DeviceActionStatus.Pending:
      default:
        throw new Error(`Unexpected device action status: ${state.status}`);
    }
  }

  /**
   * Awaits a DMK device action to completion.
   *
   * `lastValueFrom` resolves with the action's final state once the observable
   * completes (and rejects if it errors or completes without emitting), so any
   * terminal status — including `Stopped` — settles the promise instead of
   * hanging. `mapResult` then turns that final state into the output or an error.
   */
  private async resolveDeviceAction<T, E extends { _tag: string }>(
    observable: Observable<DeviceActionState<T, E, unknown>>,
  ): Promise<T> {
    return this.mapResult(await lastValueFrom(observable));
  }

  async getAppConfig(): Promise<ZcashAppConfig> {
    throw new Error("Not implemented");
  }

  async getAddress(path: string, display?: boolean): Promise<ZcashAddress> {
    const { observable } = this.signer.getAddress(path, {
      checkOnDevice: !!display,
      skipOpenApp: true,
    });

    const result = await this.resolveDeviceAction<ZcashGetAddressResult, GetAddressDAError>(
      observable,
    );

    return {
      publicKey: Buffer.from(result.publicKey).toString("hex"),
      address: result.address,
      chainCode: Buffer.from(result.chainCode).toString("hex"),
    };
  }

  private toZip32AccountPath(path: string): string {
    const normalizedPath = path.startsWith("m/") ? path.slice(2) : path;
    const segments = normalizedPath.split("/");

    if (segments.length < 3) {
      throw new Error(`Invalid Zcash derivation path: ${path}`);
    }

    const [purpose, coinType, account] = segments;
    const accountIndex = account.match(/^(\d+)'$/)?.[1];

    if (
      !accountIndex ||
      !ZCASH_COIN_TYPES.has(coinType) ||
      (purpose !== "44'" && purpose !== "32'")
    ) {
      throw new Error(`Invalid Zcash derivation path: ${path}`);
    }

    return `32'/${coinType}/${accountIndex}'`;
  }

  async getFullViewingKey(path: string): Promise<ZcashViewKey> {
    const zip32Path = this.toZip32AccountPath(path);
    const { observable } = this.signer.getFullViewingKey(zip32Path, {
      mode: "ufvk",
      skipOpenApp: true,
    });

    const result = await this.resolveDeviceAction<
      ZcashGetFullViewingKeyResult,
      GetFullViewingKeyDAError
    >(observable);

    if (result.mode !== "ufvk" || typeof result.fullViewingKey !== "string") {
      throw new Error("Unexpected full viewing key response mode");
    }

    return {
      viewKey: result.fullViewingKey,
    };
  }

  async getShieldedAddress(path: string, display?: boolean): Promise<ZcashShieldedAddress> {
    const { observable } = this.signer.getShieldedAddress(path, {
      checkOnDevice: !!display,
      skipOpenApp: true,
    });
    const result = await this.resolveDeviceAction<{ address: string }, GetShieldedAddressDAError>(
      observable,
    );
    return { address: result.address };
  }

  async getTrustedInput(): Promise<ZcashTrustedInput> {
    throw new Error("Not implemented");
  }

  private toLegacyTransaction(tx: SignerTransactionLike): LegacyTransaction {
    // A V5+ source can carry a shielded bundle that serializeTransaction strips,
    // leaving the device to hash truncated bytes and derive a txid absent from
    // the chain; the raw bytes let it hash the original. The override must stay
    // scoped to V5+ because the signer kit splits raw bytes on the V5 header
    // layout: a V4 header is shorter, so the input count is read at the wrong
    // offset. V4 keeps the serialized-fields path (LIVE-35215).
    const carriesShieldedBundle = transactionVersion(tx.version) >= FIRST_BUNDLE_CARRYING_VERSION;
    const serializedPreviousTransactionOverride =
      carriesShieldedBundle && tx.rawTxHex !== undefined
        ? Buffer.from(tx.rawTxHex, "hex")
        : undefined;
    return {
      version: tx.version,
      inputs: tx.inputs.map(input => ({
        prevout: input.prevout,
        script: input.script,
        sequence: input.sequence,
        ...(input.tree !== undefined ? { tree: input.tree } : {}),
      })),
      ...(tx.outputs !== undefined
        ? { outputs: tx.outputs.map(output => ({ amount: output.amount, script: output.script })) }
        : {}),
      ...(tx.locktime !== undefined ? { locktime: tx.locktime } : {}),
      ...(tx.timestamp !== undefined ? { timestamp: tx.timestamp } : {}),
      ...(tx.nVersionGroupId !== undefined ? { nVersionGroupId: tx.nVersionGroupId } : {}),
      ...(tx.nExpiryHeight !== undefined ? { nExpiryHeight: tx.nExpiryHeight } : {}),
      ...(tx.extraData !== undefined ? { extraData: tx.extraData } : {}),
      ...(serializedPreviousTransactionOverride !== undefined
        ? { serializedPreviousTransactionOverride }
        : {}),
    };
  }

  /**
   * Sign a transparent Zcash transaction via the DMK signer.
   *
   * Maps the Bitcoin signer's `CreateTransaction` (produced by the coin module's
   * `wallet.signAccountTx`) onto the DMK `LegacyCreateTransactionArg`, runs the
   * `signTransaction` device action, and returns the fully serialized signed
   * transaction. The DMK output is `0x`-prefixed (`HexaString`); the prefix is
   * stripped so the result matches what the Bitcoin broadcast path expects.
   */
  async createPaymentTransaction(arg: BitcoinCreateTransactionLike): Promise<string> {
    const legacyArg: LegacyCreateTransactionArg = {
      inputs: arg.inputs.map(([tx, outputIndex, script, sequence, blockHeight]) => [
        this.toLegacyTransaction(tx),
        outputIndex,
        script,
        sequence,
        blockHeight,
      ]),
      associatedKeysets: arg.associatedKeysets,
      outputScriptHex: arg.outputScriptHex,
      additionals: arg.additionals,
      ...(arg.changePath !== undefined ? { changePath: arg.changePath } : {}),
      ...(arg.lockTime !== undefined ? { lockTime: arg.lockTime } : {}),
      ...(arg.blockHeight !== undefined ? { blockHeight: arg.blockHeight } : {}),
      ...(arg.sigHashType !== undefined ? { sigHashType: arg.sigHashType } : {}),
      ...(arg.expiryHeight !== undefined ? { expiryHeight: arg.expiryHeight } : {}),
      ...(arg.network !== undefined ? { network: arg.network } : {}),
      ...(arg.nu8ActivationHeight !== undefined
        ? { nu8ActivationHeight: arg.nu8ActivationHeight }
        : {}),
    };

    // `onDeviceStreaming` (declared on the arg for legacy parity) is intentionally
    // not invoked here: DMK's `signTransaction` device action exposes no per-chunk
    // progress — its `SignTransactionDAIntermediateValue` carries only
    // `requiredUserInteraction`, with no progress/index/total to report. The legacy
    // hw-app-btc path derives those numbers from raw APDU round-trips, which DMK
    // abstracts away. The on-device signing milestone is surfaced instead via the
    // signature-requested/granted callbacks below.
    const { onDeviceSignatureRequested, onDeviceSignatureGranted } = arg;

    const { observable } = this.signer.signTransaction(legacyArg, { skipOpenApp: true });

    // The device action is already running by now; surface the on-device signature
    // request to the UI (see method doc for why this can't be observed from state).
    onDeviceSignatureRequested?.();

    const signedTx = await this.resolveDeviceAction<
      SignTransactionDAOutput,
      SignTransactionDAError
    >(observable);

    onDeviceSignatureGranted?.();

    return signedTx.startsWith("0x") ? signedTx.slice(2) : signedTx;
  }

  /**
   * Sign a PCZT via the DMK signer (Orchard V5 and Ironwood V6).
   *
   * Delegates to the DMK `signPcztTransaction` device action, which streams the
   * PCZT bundle to the device and collects all spend-authorization signatures
   * atomically. Returns `SignPcztTransactionResult` containing per-action Orchard
   * signatures (`orchard`), per-action Ironwood signatures (`ironwood`), and
   * per-input transparent signatures (`transparentInputSigs`) — callers must not
   * reorder any of these arrays before passing to `finalizeTransaction`.
   *
   * `skipOpenApp: true` is consistent with the other signer methods; the caller
   * (signOperation orchestration) is responsible for ensuring the Zcash app is open.
   */
  async signPcztTransaction(pczt: PcztTransaction): Promise<SignPcztTransactionResult> {
    const { observable } = this.signer.signPcztTransaction(pczt, { skipOpenApp: true });
    return this.resolveDeviceAction<SignPcztTransactionResult, SignPcztTransactionDAError>(
      observable,
    );
  }

  async signMessage(_path: string, _messageHex: string): Promise<ZcashSignature> {
    throw new Error("Not implemented");
  }
}
