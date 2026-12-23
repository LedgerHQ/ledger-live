import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import type { SponsoredFeeAsset } from "../../../../bridge/generic-coin-framework/sponsored";
import type { ApprovedSponsoredOffer, SponsoredTransfer } from "../types";
import { USDT_CONTRACT, USDT_FEE_ASSET } from "./usdt";

export const TRX_FEE_ASSET: SponsoredFeeAsset = {
  type: "native",
  unit: getCryptoCurrencyById("tron").units[0],
};

export const SPONSORED_TRANSFER: SponsoredTransfer = {
  sender: "TSender",
  recipient: "TRecipient",
  asset: { type: "trc20", assetReference: USDT_CONTRACT },
  amount: 1_000_000n,
};

/** A USDT rent of 3.2 USDT ($3.20) approved against a $5 Regular fee, burning no TRX. */
export const USDT_APPROVED_OFFER: ApprovedSponsoredOffer = {
  feeOptionId: "tronify",
  asset: USDT_FEE_ASSET,
  rent: 3_200_000n,
  networkFees: { rentPayment: 0n, transfer: 0n },
  topUp: { total: 800_000n, forPayment: 400_000n },
  transfer: SPONSORED_TRANSFER,
  comparison: {
    fiatCurrency: getFiatCurrencyByTicker("USD"),
    comparedIn: "fiat",
    regularFee: 20_000_000n,
    regularFeeFiat: new BigNumber(500),
    rent: 3_200_000n,
    rentFiat: new BigNumber(320),
    networkFees: 0n,
    networkFeesFiat: new BigNumber(0),
  },
};

/** A TRX rent of 2 TRX ($0.50) approved against a $5 Regular fee, burning 0.4 TRX ($0.10). */
export const TRX_APPROVED_OFFER: ApprovedSponsoredOffer = {
  feeOptionId: "tronify-trx",
  asset: TRX_FEE_ASSET,
  rent: 2_000_000n,
  networkFees: { rentPayment: 268_000n, transfer: 132_000n },
  topUp: { total: 0n, forPayment: 0n },
  transfer: SPONSORED_TRANSFER,
  comparison: {
    fiatCurrency: getFiatCurrencyByTicker("USD"),
    comparedIn: "fiat",
    regularFee: 20_000_000n,
    regularFeeFiat: new BigNumber(500),
    rent: 2_000_000n,
    rentFiat: new BigNumber(50),
    networkFees: 400_000n,
    networkFeesFiat: new BigNumber(10),
  },
};
