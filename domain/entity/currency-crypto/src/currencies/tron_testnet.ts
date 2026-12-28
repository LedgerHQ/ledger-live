import { currency } from "../define";

export const tron_testnet = currency({
  type: "CryptoCurrency",
  id: "tron_testnet",
  coinType: 195,
  name: "Tron Nile Testnet",
  managerAppName: "Tron",
  ticker: "TRX",
  scheme: "tron_testnet",
  color: "#D9012C",
  family: "tron",
  isTestnetFor: "tron",
  units: [
    {
      name: "TRX",
      code: "TRX",
      magnitude: 6,
    },
  ],
  explorerViews: [
    {
      tx: "https://nile.tronscan.org/#/transaction/$hash",
      address: "https://nile.tronscan.org/#/address/$address",
    },
  ],
  keywords: ["trx", "tron", "nile"],
  tokenTypes: ["trc10", "trc20"],
});
