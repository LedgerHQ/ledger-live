export class TronNoFrozenForBandwidth extends Error {
  override name = "TronNoFrozenForBandwidth";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronNoFrozenForBandwidth");
    if (fields) Object.assign(this, fields);
  }
}

export class TronNoFrozenForEnergy extends Error {
  override name = "TronNoFrozenForEnergy";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronNoFrozenForEnergy");
    if (fields) Object.assign(this, fields);
  }
}

export class TronUnfreezeNotExpired extends Error {
  override name = "TronUnfreezeNotExpired";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronUnfreezeNotExpired");
    if (fields) Object.assign(this, fields);
  }
}

export class TronLegacyUnfreezeNotExpired extends Error {
  override name = "TronLegacyUnfreezeNotExpired";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronLegacyUnfreezeNotExpired");
    if (fields) Object.assign(this, fields);
  }
}

export class TronVoteRequired extends Error {
  override name = "TronVoteRequired";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronVoteRequired");
    if (fields) Object.assign(this, fields);
  }
}

export class TronInvalidVoteCount extends Error {
  override name = "TronInvalidVoteCount";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronInvalidVoteCount");
    if (fields) Object.assign(this, fields);
  }
}

export class TronRewardNotAvailable extends Error {
  override name = "TronRewardNotAvailable";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronRewardNotAvailable");
    if (fields) Object.assign(this, fields);
  }
}

export class TronNoReward extends Error {
  override name = "TronNoReward";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronNoReward");
    if (fields) Object.assign(this, fields);
  }
}

export class TronInvalidFreezeAmount extends Error {
  override name = "TronInvalidFreezeAmount";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronInvalidFreezeAmount");
    if (fields) Object.assign(this, fields);
  }
}

export class TronSendTrc20ToNewAccountForbidden extends Error {
  override name = "TronSendTrc20ToNewAccountForbidden";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronSendTrc20ToNewAccountForbidden");
    if (fields) Object.assign(this, fields);
  }
}

export class TronUnexpectedFees extends Error {
  override name = "TronUnexpectedFees";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronUnexpectedFees");
    if (fields) Object.assign(this, fields);
  }
}

export class TronNotEnoughTronPower extends Error {
  override name = "TronNotEnoughTronPower";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronNotEnoughTronPower");
    if (fields) Object.assign(this, fields);
  }
}

export class TronTransactionExpired extends Error {
  override name = "TronTransactionExpired";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronTransactionExpired");
    if (fields) Object.assign(this, fields);
  }
}

export class TronNotEnoughEnergy extends Error {
  override name = "TronNotEnoughEnergy";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronNotEnoughEnergy");
    if (fields) Object.assign(this, fields);
  }
}

export class TronNoUnfrozenResource extends Error {
  override name = "TronNoUnfrozenResource";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronNoUnfrozenResource");
    if (fields) Object.assign(this, fields);
  }
}

export class TronInvalidUnDelegateResourceAmount extends Error {
  override name = "TronInvalidUnDelegateResourceAmount";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronInvalidUnDelegateResourceAmount");
    if (fields) Object.assign(this, fields);
  }
}

export class TronEmptyPage extends Error {
  override name = "TronEmptyPage";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronEmptyPage");
    if (fields) Object.assign(this, fields);
  }
}

export class TronPageServedTwice extends Error {
  override name = "TronPageServedTwice";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronPageServedTwice");
    if (fields) Object.assign(this, fields);
  }
}

/**
 * The node does not know yet a transaction TronGrid listed internal transfers for — it lags behind.
 * Its receipt holds the TRX its contracts moved, so the page cannot be served without it: retry it.
 */
export class TronMissingReceipt extends Error {
  override name = "TronMissingReceipt";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronMissingReceipt");
    if (fields) Object.assign(this, fields);
  }
}

/**
 * The node did not serve the receipts of a block with contract calls: the value they moved is only
 * in the receipts, so the block cannot be served without them. Retry it.
 */
export class TronMissingBlockReceipts extends Error {
  override name = "TronMissingBlockReceipts";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronMissingBlockReceipts");
    if (fields) Object.assign(this, fields);
  }
}

export class TronEmptyAccount extends Error {
  override name = "TronEmptyAccount";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronEmptyAccount");
    if (fields) Object.assign(this, fields);
  }
}

export class MaybeKeepTronAccountAlive extends Error {
  override name = "MaybeKeepTronAccountAlive";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "MaybeKeepTronAccountAlive");
    if (fields) Object.assign(this, fields);
  }
}

export class NotEnoughGas extends Error {
  override name = "NotEnoughGas";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "NotEnoughGas");
    if (fields) Object.assign(this, fields);
  }
}

/** Tronify's response or price is unusable. `resCode`: the REST error code; `rule`: the
 * pre-signing check that refused the payment; `payCoinAmt` and `payCoinCode`: what an order priced
 * above the approved ceiling, but within the cap, charges. */
export class TronifyApiError extends Error {
  override name = "TronifyApiError";
  resCode?: number;
  rule?: string;
  orderId?: string;
  payCoinAmt?: string;
  payCoinCode?: string;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "TronifyApiError");
    if (fields) Object.assign(this, fields);
  }
}

/** An energy-rent operation was requested but no provider is configured in coin-config. */
export class EnergyRentProviderNotConfigured extends Error {
  override name = "EnergyRentProviderNotConfigured";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "EnergyRentProviderNotConfigured");
    if (fields) Object.assign(this, fields);
  }
}

/** Carries `paymentTxId` for the support/refund message. */
export class EnergyDelegationTimeoutError extends Error {
  override name = "EnergyDelegationTimeoutError";
  paymentTxId?: string;
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "EnergyDelegationTimeoutError");
    if (fields) Object.assign(this, fields);
  }
}

export class EnergyDeliveryAbortedError extends Error {
  override name = "EnergyDeliveryAbortedError";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "EnergyDeliveryAbortedError");
    if (fields) Object.assign(this, fields);
  }
}

export class EnergyRentUnsupportedIntent extends Error {
  override name = "EnergyRentUnsupportedIntent";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "EnergyRentUnsupportedIntent");
    if (fields) Object.assign(this, fields);
  }
}

/** The balance in the coin paying the rent cannot cover it; raised before any order exists. */
export class EnergyRentInsufficientBalance extends Error {
  override name = "EnergyRentInsufficientBalance";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "EnergyRentInsufficientBalance");
    if (fields) Object.assign(this, fields);
  }
}

/** The signed energy-rent payment is not signed by its owner key. */
export class EnergyRentSignatureMismatch extends Error {
  override name = "EnergyRentSignatureMismatch";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "EnergyRentSignatureMismatch");
    if (fields) Object.assign(this, fields);
  }
}

export class InvalidRawDataHex extends Error {
  override name = "InvalidRawDataHex";
  constructor(message?: string, fields?: Record<string, unknown>) {
    super(message || "InvalidRawDataHex");
    if (fields) Object.assign(this, fields);
  }
}
