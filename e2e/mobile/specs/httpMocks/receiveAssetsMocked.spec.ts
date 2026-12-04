import { device } from "detox";
import { mockData } from "@ledgerhq/live-common/modularDrawer/__mocks__/dada.mock";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import type { HttpMockRule } from "@ledgerhq/live-e2e-shared/bridge/types";
import { getLogs } from "@e2e/bridge/server";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { launchApp } from "@e2e/helpers/commonHelpers";
import { attachNetworkLogsToAllure } from "@e2e/utils/loggingUtils";
import { initReceiveApp } from "@e2e/specs/verifyAddress/receivePerTest/initReceiveApp";
import { closeReceive } from "@e2e/specs/verifyAddress/receivePerTest/receiveAddress";

const onlyBitcoin = <T extends Record<string, unknown>>(entries: T) =>
  Object.fromEntries(Object.entries(entries).filter(([id]) => id === "bitcoin"));

const bitcoinOnlyAssets = {
  ...mockData,
  cryptoAssets: onlyBitcoin(mockData.cryptoAssets),
  networks: onlyBitcoin(mockData.networks),
  cryptoOrTokenCurrencies: onlyBitcoin(mockData.cryptoOrTokenCurrencies),
  interestRates: onlyBitcoin(mockData.interestRates),
  markets: onlyBitcoin(mockData.markets),
  currenciesOrder: { ...mockData.currenciesOrder, metaCurrencyIds: ["bitcoin"] },
};

const dadaServesBitcoinOnly: HttpMockRule[] = [
  { method: "GET", url: "https://dada.api.ledger.com/v1/assets", json: bitcoinOnlyAssets },
  { method: "GET", url: "https://dada.api.ledger-test.com/v1/assets", json: bitcoinOnlyAssets },
];

describe("Receive - assets from a mocked asset service", () => {
  beforeAll(async () => {
    const port = await launchApp({
      newInstance: true,
      launchArgs: { httpMocks: JSON.stringify(dadaServesBitcoinOnly) },
    });
    await device.reverseTcpPort(port);
    await initReceiveApp();
  });
  beforeEach(() => app.portfolio.openReceiveDrawer());
  afterEach(async () => {
    await app.modularDrawer.tapDrawerCloseButton({ onlyIfVisible: true });
    await closeReceive({ onlyIfVisible: true });
  });
  afterAll(async () => {
    await attachNetworkLogsToAllure(await getLogs());
  });

  setTeamOwner(Team.WALLET_XP, { folder: TestFolder.RECEIVE });
  it("Receive - lists only the assets the asset service returns", async () => {
    await app.modularDrawer.validateAssetsScreen([Currency.BTC.ticker]);
    await app.modularDrawer.validateAssetsNotPresent([Currency.ETH.ticker]);
  });
});
