/**
 * Cardano error thrown when transaction amount is less then minUtxo
 */
export class CardanoMinAmountError extends Error {
  override name = "CardanoMinAmountError";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoMinAmountError");
    if (fields) Object.assign(this, fields);
  }
}

/**
 * Cardano error thrown when user don't have enough fund for deposit
 */
export class CardanoStakeKeyDepositError extends Error {
  override name = "CardanoStakeKeyDepositError";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoStakeKeyDepositError");
    if (fields) Object.assign(this, fields);
  }
}

/**
 * Cardano error thrown when not enough funds to perform transaction
 */
export class CardanoNotEnoughFunds extends Error {
  override name = "CardanoNotEnoughFunds";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoNotEnoughFunds");
    if (fields) Object.assign(this, fields);
  }
}

export class CardanoInvalidPoolId extends Error {
  override name = "CardanoInvalidPoolId";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoInvalidPoolId");
    if (fields) Object.assign(this, fields);
  }
}

export class CardanoInvalidDRepId extends Error {
  override name = "CardanoInvalidDRepId";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoInvalidDRepId");
    if (fields) Object.assign(this, fields);
  }
}

/** Warning: the vote delegation target is the account's current one. */
export class CardanoVoteDelegationUnchanged extends Error {
  override name = "CardanoVoteDelegationUnchanged";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoVoteDelegationUnchanged");
    if (fields) Object.assign(this, fields);
  }
}

/** The rewards cannot be withdrawn, so the account cannot undelegate, before a vote delegation. */
export class CardanoVoteDelegationRequired extends Error {
  override name = "CardanoVoteDelegationRequired";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoVoteDelegationRequired");
    if (fields) Object.assign(this, fields);
  }
}

/** The account has no staking rewards to claim. */
export class CardanoNoRewardsToClaim extends Error {
  override name = "CardanoNoRewardsToClaim";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoNoRewardsToClaim");
    if (fields) Object.assign(this, fields);
  }
}

/** Warning: a vote delegation may not be in effect, and the network then rejects the claim. */
export class CardanoVoteDelegationUnknown extends Error {
  override name = "CardanoVoteDelegationUnknown";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoVoteDelegationUnknown");
    if (fields) Object.assign(this, fields);
  }
}

/** The claim would leave less than `amount` ADA, the minimum that its change output must hold. */
export class CardanoClaimChangeTooLow extends Error {
  override name = "CardanoClaimChangeTooLow";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoClaimChangeTooLow");
    if (fields) Object.assign(this, fields);
  }
}

/**
 * Cardano warning/error for high fees
 */
export class CardanoFeeHigh extends Error {
  override name = "CardanoFeeHigh";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoFeeHigh");
    if (fields) Object.assign(this, fields);
  }
}

export class CardanoFeeTooHigh extends Error {
  override name = "CardanoFeeTooHigh";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoFeeTooHigh");
    if (fields) Object.assign(this, fields);
  }
}

export class CardanoInvalidProtoParams extends Error {
  override name = "CardanoInvalidProtoParams";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoInvalidProtoParams");
    if (fields) Object.assign(this, fields);
  }
}

export class CardanoMemoExceededSizeError extends Error {
  override name = "CardanoMemoExceededSizeError";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "CardanoMemoExceededSizeError");
    if (fields) Object.assign(this, fields);
  }
}

export class CardanoSyncRequired extends Error {
  override name = "CardanoSyncRequired";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message ?? "CardanoSyncRequired");
    if (fields) Object.assign(this, fields);
  }
}

export class AccountAwaitingSendPendingOperations extends Error {
  override name = "AccountAwaitingSendPendingOperations";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message ?? "AccountAwaitingSendPendingOperations");
    if (fields) Object.assign(this, fields);
  }
}

export class ValAddressRequired extends Error {
  override name = "ValAddressRequired";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message ?? "ValAddressRequired");
    if (fields) Object.assign(this, fields);
  }
}

/** A coin-config value that breaks an invariant of its reader, such as a zero page size. */
export class CardanoInvalidConfigError extends Error {
  override name = "CardanoInvalidConfigError";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message ?? "CardanoInvalidConfigError");
    if (fields) Object.assign(this, fields);
  }
}

export class CardanoDRepListError extends Error {
  override name = "CardanoDRepListError";
  // The backend page that failed, so a caller can resume from it.
  readonly pageNo: number;
  constructor(message: string, { pageNo, cause }: { pageNo: number; cause?: unknown }) {
    super(message);
    this.pageNo = pageNo;
    this.cause = cause;
  }
}
