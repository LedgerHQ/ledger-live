import { currency } from "../define";

export const klaytn = currency({
  type: "CryptoCurrency",
  id: "klaytn",
  coinType: 60,
  name: "Kaia",
  managerAppName: "Ethereum",
  ticker: "KAIA",
  scheme: "klaytn",
  color: "#FF8B00",
  family: "evm",
  keywords: ["kaia", "klaytn", "klay"],
  units: [
    {
      name: "KAIA",
      code: "KAIA",
      magnitude: 18,
    },
    {
      name: "Gwei",
      code: "Gwei",
      magnitude: 9,
    },
    {
      name: "Mwei",
      code: "Mwei",
      magnitude: 6,
    },
    {
      name: "Kwei",
      code: "Kwei",
      magnitude: 3,
    },
    {
      name: "wei",
      code: "wei",
      magnitude: 0,
    },
  ],
  explorerViews: [
    {
      tx: "https://www.klaytnfinder.io/tx/$hash",
      address: "https://www.klaytnfinder.io/account/$address",
      token: "https://www.klaytnfinder.io/token/$address",
    },
  ],
});
