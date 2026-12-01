export class AccountNotFound extends Error {
  override name = "AccountNotFound";
  constructor() {
    super("The account to receive on has no account entry");
  }
}
