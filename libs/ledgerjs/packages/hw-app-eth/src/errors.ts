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
  constructor(message?: string) {
    super(message || "CeloAppPleaseEnableContractData");
  }
}
