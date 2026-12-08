import { track } from "@shared/analytics";

const EARN = "Earn";

// No address contains whitespace or fits a 20-digit number or a 12-character ticker.
const NUMBER_THEN_TICKER = /^\d{1,20}(?:\.\d{1,18})?\s+[A-Za-z][\w.-]{0,11}$/;
const TICKER_THEN_NUMBER = /^[A-Za-z][\w.-]{0,11}\s+\d{1,20}(?:\.\d{1,18})?$/;
const BARE_NUMBER = /^\d{1,20}(?:\.\d{1,18})?$/;
const EXPONENT_NUMBER = /^[+-]?\d+(?:\.\d+)?[eE][+-]?\d+$/;

function trackableAmount(amount: string | undefined): string | undefined {
  const input = amount?.trim();
  if (input === undefined || EXPONENT_NUMBER.test(input)) return undefined;
  const isNumberWithTicker = [NUMBER_THEN_TICKER, TICKER_THEN_NUMBER, BARE_NUMBER].some(format =>
    format.test(input),
  );
  return isNumberWithTicker ? amount : undefined;
}

// Only an EVM vault id comes from Ledger's vault allowlist; a Solana `--product` is not checked.
export function allowlistedVaultId(result: {
  family: string;
  product?: string;
}): string | undefined {
  return result.family === "evm" ? result.product : undefined;
}

export function trackEarnYieldsRequested(p: { network: string }): void {
  track("earnyields_requested", {
    page: EARN,
    network: p.network,
  });
}

export function trackEarnYieldsReturned(p: { network: string; rowsCount: number }): void {
  track("earnyields_returned", {
    page: EARN,
    network: p.network,
    rowsCount: p.rowsCount,
  });
}

export function trackEarnPositionsRequested(p: { network: string }): void {
  track("earnpositions_requested", {
    page: EARN,
    network: p.network,
  });
}

export function trackEarnPositionsReturned(p: { network: string; positionsCount: number }): void {
  track("earnpositions_returned", {
    page: EARN,
    network: p.network,
    positionsCount: p.positionsCount,
  });
}

export function trackEarnDepositStarted(p: {
  family: string;
  network: string;
  amount: string;
  dryRun: boolean;
}): void {
  track("earndeposit_started", {
    page: EARN,
    family: p.family,
    network: p.network,
    amount: trackableAmount(p.amount),
    dryRun: p.dryRun,
  });
}

export function trackEarnDepositCompleted(p: {
  family: string;
  network: string;
  product?: string;
  amount: string;
  status: string;
  transactionsCount: number;
}): void {
  track("earndeposit_completed", {
    page: EARN,
    family: p.family,
    network: p.network,
    product: p.product,
    amount: p.amount,
    status: p.status,
    transactionsCount: p.transactionsCount,
  });
}

export function trackEarnDepositRejected(p: { network: string; device?: string }): void {
  track("earndeposit_rejected", {
    page: EARN,
    network: p.network,
    device: p.device,
  });
}

export function trackEarnDepositFailed(p: { errorCode: string; errorMessage?: string }): void {
  track("earndeposit_failed", {
    page: EARN,
    errorCode: p.errorCode,
    ...(p.errorMessage === undefined ? {} : { errorMessage: p.errorMessage }),
  });
}

export function trackEarnWithdrawStarted(p: {
  family: string;
  network: string;
  // A Solana stake account is a user-specific base58 public key tied to the wallet. wallet-cli
  // deliberately anonymizes analytics (fixed user id, `ip: 0.0.0.0`) and never lets raw addresses
  // leave the machine, so we only track *whether* a stake account was targeted, not its value.
  hasStakeAccount: boolean;
  amount?: string;
  finalize: boolean;
  dryRun: boolean;
}): void {
  track("earnwithdraw_started", {
    page: EARN,
    family: p.family,
    network: p.network,
    hasStakeAccount: p.hasStakeAccount,
    amount: trackableAmount(p.amount),
    finalize: p.finalize,
    dryRun: p.dryRun,
  });
}

export function trackEarnWithdrawCompleted(p: {
  family: string;
  network: string;
  product?: string;
  status: string;
  transactionsCount: number;
}): void {
  track("earnwithdraw_completed", {
    page: EARN,
    family: p.family,
    network: p.network,
    product: p.product,
    status: p.status,
    transactionsCount: p.transactionsCount,
  });
}

export function trackEarnWithdrawRejected(p: { network: string; device?: string }): void {
  track("earnwithdraw_rejected", {
    page: EARN,
    network: p.network,
    device: p.device,
  });
}

export function trackEarnWithdrawFailed(p: { errorCode: string; errorMessage?: string }): void {
  track("earnwithdraw_failed", {
    page: EARN,
    errorCode: p.errorCode,
    ...(p.errorMessage === undefined ? {} : { errorMessage: p.errorMessage }),
  });
}
