export class TrustchainOutdated extends Error {
  override name = "TrustchainOutdated";
  constructor() {
    super("Wallet sync data is outdated");
  }
}
