import type { AccountUUID } from "@domain/entity-account";

export type SignTransactionInput = {
  readonly accountUUID: AccountUUID;
  readonly rawTransaction: string;
  readonly derivationPath: string;
};

export type SignTransactionOutput = {
  readonly signatures: readonly string[];
  readonly pubkey?: string;
};

export type SignMessageInput = {
  readonly accountUUID: AccountUUID;
  readonly message: string;
  readonly derivationPath: string;
};

/**
 * Generic hardware signing port consumed by Wallet API and Send Device Intents, holding
 * `AccountUUID` and keeping DMK / device sessions outside `AccountModuleApi`.
 */
export type CoinSignerPort = {
  signTransaction(
    input: SignTransactionInput,
    signal?: AbortSignal,
  ): Promise<SignTransactionOutput>;
  signMessage?(input: SignMessageInput, signal?: AbortSignal): Promise<string>;
};
