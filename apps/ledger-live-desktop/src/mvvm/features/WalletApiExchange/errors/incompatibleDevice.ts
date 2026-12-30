import type {
  ShowExchangeErrorIntentJobState,
  StartExchangeIntentInput,
} from "@ledgerhq/live-common/exchange/intents/index";
import { getIncompatibleCurrencyKeys } from "@ledgerhq/live-common/exchange/swap/getIncompatibleCurrencyKeys";
import { ExchangeType } from "@ledgerhq/live-common/wallet-api/handlers/types";
import { getCurrencyForAccount } from "@ledgerhq/types-live";

const incompatibleProviders = new Set(["thorswap", "lifi"]);

type Reason =
  | { variant: "provider"; provider: string }
  | { variant: "currency"; keys: NonNullable<ReturnType<typeof getIncompatibleCurrencyKeys>> };

export class NanoSIncompatibility {
  constructor(
    readonly reason: Reason,
    readonly sourceCurrencyId?: string,
    readonly targetCurrencyId?: string,
  ) {}
}

export class IncompatibleExchangeDeviceError extends Error {
  override name = "IncompatibleExchangeDeviceError";

  constructor(readonly incompatibility: NanoSIncompatibility) {
    super("This swap is not supported on Ledger Nano S");
  }
}

export function checkNanoSSwap({
  provider,
  exchange,
  exchangeType,
}: StartExchangeIntentInput): NanoSIncompatibility | undefined {
  if (exchangeType !== ExchangeType.SWAP) return;

  const fromAccount = exchange?.fromAccount;
  const toAccount = exchange && "toAccount" in exchange ? exchange.toAccount : undefined;
  const fromCurrency =
    exchange?.fromCurrency ?? (fromAccount && getCurrencyForAccount(fromAccount));
  const toCurrency =
    (exchange && "toCurrency" in exchange && exchange.toCurrency) ||
    (toAccount && getCurrencyForAccount(toAccount));

  if (provider && incompatibleProviders.has(provider.toLowerCase())) {
    return new NanoSIncompatibility(
      { variant: "provider", provider: provider.toLowerCase() },
      fromCurrency?.id,
      toCurrency?.id,
    );
  }

  if (!fromAccount || !toAccount || !fromCurrency || !toCurrency) return;
  const keys = getIncompatibleCurrencyKeys({
    fromAccount,
    fromCurrency,
    fromParentAccount: exchange?.fromParentAccount,
    toAccount,
    toCurrency,
    toParentAccount:
      exchange && "toParentAccount" in exchange ? exchange.toParentAccount : undefined,
  });
  if (keys) {
    return new NanoSIncompatibility({ variant: "currency", keys }, fromCurrency.id, toCurrency.id);
  }
}

export function getIncompatibility(state: ShowExchangeErrorIntentJobState) {
  if (state.type === "incompatible-device") {
    return new NanoSIncompatibility(
      { variant: "provider", provider: state.provider.toLowerCase() },
      state.sourceCurrencyId,
      state.targetCurrencyId,
    );
  }
  const { error } = state;
  if (error instanceof IncompatibleExchangeDeviceError) return error.incompatibility;
  const { cause } = error;
  if (
    cause &&
    typeof cause === "object" &&
    "incompatibility" in cause &&
    cause.incompatibility instanceof NanoSIncompatibility
  ) {
    return cause.incompatibility;
  }
}
