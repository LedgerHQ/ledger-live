import type { Logger } from "@ledgerhq/coin-module-framework/config";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../../config";
import { decode58Check } from "../../network/format";
import { EnergyRentProviderNotConfigured, TronifyApiError } from "../../types/errors";
import {
  DEFAULT_TRONIFY_MAX_RENT_AMOUNT,
  DEFAULT_TRONIFY_MAX_RENT_AMOUNT_TRX,
  DEFAULT_TRONIFY_RENT_PRICE_MARGIN,
  tronifyPayAsset,
  type RentPayCoin,
} from "../constants";

const TRON_ADDRESS_HEX = /^41[0-9a-f]{40}$/;

function tronAddressHex(address: unknown): string | null {
  if (typeof address !== "string") return null;
  try {
    const hex = decode58Check(address).toLowerCase();
    return TRON_ADDRESS_HEX.test(hex) ? hex : null;
  } catch {
    return null;
  }
}

/** The addresses a rent payment may go to, as lower-case 41-prefixed hex. Throws unless coin-config
 * lists at least one and every entry is valid, so a bad entry disables the option rather than
 * dropping a payee. */
export function tronifyPaymentAddresses(config: TronCoinConfig): ReadonlySet<string> {
  const listed: unknown = config.energyRent?.tronify?.paymentAddresses;
  const addresses = Array.isArray(listed) ? listed.map(tronAddressHex) : [];
  if (addresses.length === 0 || addresses.includes(null)) {
    throw new EnergyRentProviderNotConfigured(
      "Tronify payment addresses are missing or invalid in coin-config",
    );
  }
  return new Set(addresses as string[]);
}

function readNumber(
  logger: Logger,
  value: unknown,
  fallback: number,
  isValid: (value: number) => boolean,
  name: string,
): number {
  if (value === undefined) return fallback;
  if (typeof value === "number" && Number.isFinite(value) && isValid(value)) return value;
  logger("tron/energyRent", `ignoring invalid coin-config ${name}, using default`, { value });
  return fallback;
}

const trxPaymentSwitch = (config: TronCoinConfig): unknown =>
  config.energyRent?.tronify?.trxPaymentEnabled;

/** USDT is always allowed; TRX needs its coin-config switch on. */
export function isPayCoinEnabled(config: TronCoinConfig, payCoin: RentPayCoin): boolean {
  return payCoin !== "TRX" || trxPaymentSwitch(config) === true;
}

export function assertPayCoinEnabled(config: TronCoinConfig, payCoin: RentPayCoin): void {
  if (!isPayCoinEnabled(config, payCoin)) {
    throw new EnergyRentProviderNotConfigured(
      `Tronify rent cannot be paid in TRX: coin-config trxPaymentEnabled is ${String(trxPaymentSwitch(config))}`,
    );
  }
}

/** Called before ordering: a payment that cannot be verified must not leave an unpaid order behind. */
export function assertRentPaymentVerifiable(payCoin: RentPayCoin): void {
  if (payCoin !== "USDT") {
    throw new TronifyApiError(`An energy-rent payment in ${payCoin} cannot be verified yet`, {
      rule: "payCoin",
    });
  }
}

const RENT_CAPS = {
  USDT: { setting: "maxRentAmount", fallback: DEFAULT_TRONIFY_MAX_RENT_AMOUNT },
  TRX: { setting: "maxRentAmountTrx", fallback: DEFAULT_TRONIFY_MAX_RENT_AMOUNT_TRX },
} as const;

/** The most one rental may cost, in base units of `payCoin`. */
export function maxRentBaseUnits(
  logger: Logger,
  config: TronCoinConfig,
  payCoin: RentPayCoin,
): BigNumber {
  const { setting, fallback } = RENT_CAPS[payCoin];
  const cap = readNumber(
    logger,
    config.energyRent?.tronify?.[setting],
    fallback,
    value => value > 0,
    setting,
  );
  return new BigNumber(cap)
    .shiftedBy(tronifyPayAsset(payCoin).unit.magnitude)
    .integerValue(BigNumber.ROUND_FLOOR);
}

export function rentPriceMargin(logger: Logger, config: TronCoinConfig): number {
  return readNumber(
    logger,
    config.energyRent?.tronify?.rentPriceMargin,
    DEFAULT_TRONIFY_RENT_PRICE_MARGIN,
    value => value >= 0 && value < 1,
    "rentPriceMargin",
  );
}
