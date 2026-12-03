export class AccountNotFound extends Error {
  override name = "AccountNotFound";
  constructor() {
    super("The account to receive on has no account entry");
  }
}

export class TokenNotFound extends Error {
  override name = "TokenNotFound";
  constructor() {
    super("The token to receive is not in the currency list");
  }
}
