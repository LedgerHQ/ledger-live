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
