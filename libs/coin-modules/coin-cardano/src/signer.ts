import { CardanoLikeNetworkParameters } from "./types";

export type CardanoAddress = {
  addressHex: string;
};
// Coming from @cardano-foundation/ledgerjs-hw-app-cardano code (type SignedTransactionData)
type BIP32Path = Array<number>;
export type Witness = {
  path: BIP32Path;
  witnessSignatureHex: string;
};
export type CardanoSignature = {
  txHashHex: string;
  witnesses: Array<Witness>;
};
// Coming from @cardano-foundation/ledgerjs-hw-app-cardano code (type ExtendedPublicKey)
export type CardanoExtendedPublicKey = {
  publicKeyHex: string;
  chainCodeHex: string;
};
// Coming from @cardano-foundation/ledgerjs-hw-app-cardano code (type TxOutputFormat)
export enum CardanoTxOutputFormat {
  ARRAY_LEGACY = 0,
  MAP_BABBAGE = 1,
}
export type GetAddressRequest = {
  path: string;
  stakingPathString: string;
  networkParams: CardanoLikeNetworkParameters;
  verify?: boolean;
};

export type SignerTxInput = {
  txHashHex: string;
  outputIndex: number;
  path: string | null;
};
export type SignerTxOutput = {
  format: CardanoTxOutputFormat;
  amount: string;
  destination:
    | {
        isDeviceOwnedAddress: false;
        params: {
          addressHex: string;
        };
      }
    | {
        isDeviceOwnedAddress: true;
        params: {
          spendingPath: string;
          stakingPath: string;
        };
      };
  tokenBundle: Array<{
    policyIdHex: string;
    tokens: Array<{
      assetNameHex: string;
      amount: string;
    }>;
  }>;
};

export type RegistrationCertificate = {
  type: "REGISTRATION";
  params: {
    stakeCredential: {
      keyPath: string;
    };
    deposit: string;
  };
};

export type DeregistrationCertificate = {
  type: "DEREGISTRATION";
  params: {
    stakeCredential: {
      keyPath: string;
    };
    deposit: string;
  };
};

export type DelegationCertificate = {
  type: "DELEGATION";
  params: {
    stakeCredential: {
      keyPath: string;
    };
    poolKeyHashHex: string;
  };
};

export type SignerDRep =
  | { type: "KEY_HASH"; keyHashHex: string }
  | { type: "SCRIPT_HASH"; scriptHashHex: string }
  | { type: "ABSTAIN" }
  | { type: "NO_CONFIDENCE" };

export type VoteDelegationCertificate = {
  type: "VOTE_DELEGATION";
  params: {
    stakeCredential: {
      keyPath: string;
    };
    dRep: SignerDRep;
  };
};

export type SignerTxCertificate =
  | RegistrationCertificate
  | DeregistrationCertificate
  | DelegationCertificate
  | VoteDelegationCertificate;

export type SignerTxWithdrawal = {
  stakeCredential: {
    keyPath: string;
  };
  amount: string;
};
export type SignerTransaction = {
  inputs: Array<SignerTxInput>;
  outputs: Array<SignerTxOutput>;
  certificates: Array<SignerTxCertificate>;
  withdrawals: Array<SignerTxWithdrawal>;
  fee: string;
  ttl?: string;
  auxiliaryData: string | null;
};
export type CardanoSignRequest = {
  transaction: SignerTransaction;
  networkParams: CardanoLikeNetworkParameters;
};
export type CardanoAppVersion = {
  major: number;
  minor: number;
  patch: number;
};
export interface CardanoSigner {
  getAddress(addressRequest: GetAddressRequest): Promise<CardanoAddress>;
  getPublicKey(accountPath: string): Promise<CardanoExtendedPublicKey>;
  getAppVersion(): Promise<CardanoAppVersion>;
  sign(signRequest: CardanoSignRequest): Promise<CardanoSignature>;
}
