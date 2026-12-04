export class EthAppPleaseEnableContractData extends Error {
  override name = "EthAppPleaseEnableContractData";
  cause?: unknown;
  constructor(message?: string, cause?: unknown) {
    super(message || "EthAppPleaseEnableContractData");
    this.cause = cause;
  }
}
export class EthAppTransactionSigningFailed extends Error {
  override name = "EthAppTransactionSigningFailed";
  // Not `statusCode`: withDevice rebuilds any error carrying one as a bare TransportStatusError.
  statusWord?: number;
  blindSigningEnabled?: boolean;
  cause?: unknown;
  constructor(
    message?: string,
    details: { statusWord?: number; blindSigningEnabled?: boolean; cause?: unknown } = {},
  ) {
    super(message || "EthAppTransactionSigningFailed");
    this.statusWord = details.statusWord;
    this.blindSigningEnabled = details.blindSigningEnabled;
    this.cause = details.cause;
  }
}
export class EthAppNftNotSupported extends Error {
  override name = "EthAppNftNotSupported";
  constructor(message?: string) {
    super(message || "EthAppNftNotSupported");
  }
}
export class CeloAppPleaseEnableContractData extends Error {
  override name = "CeloAppPleaseEnableContractData";
  cause?: unknown;
  constructor(message?: string, cause?: unknown) {
    super(message || "CeloAppPleaseEnableContractData");
    this.cause = cause;
  }
}
export class CeloAppTransactionSigningFailed extends Error {
  override name = "CeloAppTransactionSigningFailed";
  // Not `statusCode`: withDevice rebuilds any error carrying one as a bare TransportStatusError.
  statusWord?: number;
  blindSigningEnabled?: boolean;
  cause?: unknown;
  constructor(
    message?: string,
    details: { statusWord?: number; blindSigningEnabled?: boolean; cause?: unknown } = {},
  ) {
    super(message || "CeloAppTransactionSigningFailed");
    this.statusWord = details.statusWord;
    this.blindSigningEnabled = details.blindSigningEnabled;
    this.cause = details.cause;
  }
}
export class CeloAppFeeCurrencyNotRecognized extends Error {
  override name = "CeloAppFeeCurrencyNotRecognized";
  feeCurrency?: string;
  cause?: unknown;
  constructor(message?: string, details: { feeCurrency?: string; cause?: unknown } = {}) {
    super(message || "CeloAppFeeCurrencyNotRecognized");
    this.feeCurrency = details.feeCurrency;
    this.cause = details.cause;
  }
}
