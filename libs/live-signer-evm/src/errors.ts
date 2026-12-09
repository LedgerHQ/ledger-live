export class EthAppPleaseEnableContractData extends Error {
  override name = "EthAppPleaseEnableContractData";
  constructor(message?: string, cause?: unknown) {
    super(message || "EthAppPleaseEnableContractData", cause === undefined ? undefined : { cause });
  }
}

export class EthAppTransactionSigningFailed extends Error {
  override name = "EthAppTransactionSigningFailed";
  // Not `statusCode`: withDevice rebuilds any error carrying one as a bare TransportStatusError.
  statusWord?: number;
  blindSigningEnabled?: boolean;
  constructor(
    message?: string,
    details: { statusWord?: number; blindSigningEnabled?: boolean; cause?: unknown } = {},
  ) {
    super(
      message || "EthAppTransactionSigningFailed",
      details.cause === undefined ? undefined : { cause: details.cause },
    );
    this.statusWord = details.statusWord;
    this.blindSigningEnabled = details.blindSigningEnabled;
  }
}
