export class CoinUIHostMissingError extends Error {
  override name = "CoinUIHostMissingError";
  constructor() {
    super("useCoinUIHost needs the coin UI middleware in the store");
  }
}
