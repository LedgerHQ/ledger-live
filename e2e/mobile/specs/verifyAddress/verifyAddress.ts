import { AccountType } from "@ledgerhq/live-e2e-shared/enum/Account";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { overrideLiveConfig } from "@e2e/bridge/server";
import {
  describeIfNanoS,
  describeIfNanoSSupports,
  describeIfNotNanoS,
  legacyReceiveDescribe,
} from "@e2e/helpers/commonHelpers";
import { isReceiveBlockedOnLNS } from "@ledgerhq/live-e2e-shared/nanoSSupport";
import type { TestMetaOptions } from "@e2e/models/testOptions";

const LNS_DEPRECATION_WARNING_TITLE = "support on Ledger Nano S™ via Ledger Wallet™ will end";

type VerifyAddressTestOptions = TestMetaOptions & {
  account: AccountType;
  /** The new receive screen does not cover this account: QA does. */
  legacyReceiveOnly?: boolean;
  /** Live config keys applied before the app init. */
  liveConfigOverrides?: Record<string, unknown>;
  /** Seed the account with its derivation scheme. */
  useScheme?: boolean;
};

async function verifyAddressOnNewReceiveFlow(account: AccountType) {
  await app.receive.expectAddressShown();
  const displayedAddress = await app.receive.getAddressDisplayed();
  await app.receive.tapVerify();
  await app.speculos.expectValidAddressDevice(account, displayedAddress);
  await app.receive.expectAddressSecurelyDisplayed();
  await app.receive.closeAddressSecurelyDisplayed();
  await app.receive.expectAddress(displayedAddress);
}

export function runVerifyAddressTest(options: VerifyAddressTestOptions) {
  const { account, tmsLinks, tags, legacyReceiveOnly, liveConfigOverrides, useScheme } = options;
  const describeOnDevice = isReceiveBlockedOnLNS(account.currency.id)
    ? describeIfNotNanoS
    : describeIfNanoSSupports(account.currency.id);
  const describeVerify = legacyReceiveOnly
    ? legacyReceiveDescribe(describeOnDevice)
    : describeOnDevice;
  describeVerify("Receive", () => {
    beforeAll(async () => {
      if (liveConfigOverrides) await overrideLiveConfig(liveConfigOverrides);
      await app.init({
        speculosApp: account.currency.speculosApp,
        cliCommands: [liveDataCommand(account, { useScheme })],
      });
      await app.mainNavigation.waitForWallet40Ready();
    });

    setTeamOwner(coinTeamOwner(account.currency.id), { folder: TestFolder.RECEIVE });
    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it(`[${account.currency.testLabel}] - Verify address`, async () => {
      await app.account.openViaDeeplink();
      await app.account.goToAccountByName(account.accountName);
      await app.account.tapReceive();
      if (app.receive.usesNewFlow()) {
        await verifyAddressOnNewReceiveFlow(account);
        return;
      }
      await app.receive.selectVerifyAddress();
      const displayedAddress = await app.receive.getFreshAddressDisplayed();
      await app.speculos.expectValidAddressDevice(account, displayedAddress);
      await app.receive.expectReceivePageIsDisplayed({
        tickerName: account.currency.ticker,
        accountName: account.accountName,
      });
      await app.receive.expectAddressIsCorrect(displayedAddress);
    });
  });
}

type ReceiveDeprecatedOnLNSTestOptions = {
  account: AccountType;
  tmsLinks: string[];
  tags: string[];
};

export function runReceiveDeprecatedOnLNSTest(options: ReceiveDeprecatedOnLNSTestOptions) {
  const { account, tmsLinks, tags } = options;
  legacyReceiveDescribe(describeIfNanoS)("Receive", () => {
    beforeAll(async () => {
      await app.init({
        speculosApp: account.currency.speculosApp,
        cliCommands: [liveDataCommand(account)],
      });
      await app.mainNavigation.waitForWallet40Ready();
    });

    setTeamOwner(coinTeamOwner(account.currency.id), { folder: TestFolder.RECEIVE });
    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it(`[${account.currency.testLabel}] - Verify address - deprecation warning on Nano S`, async () => {
      await app.account.openViaDeeplink();
      await app.account.goToAccountByName(account.accountName);
      await app.account.tapReceive();
      await app.receive.selectVerifyAddress();
      await app.receive.expectDeviceDeprecationWarning(LNS_DEPRECATION_WARNING_TITLE);
      await app.receive.continueDeviceDeprecationWarning();
      const displayedAddress = await app.receive.getFreshAddressDisplayed();
      await app.speculos.expectValidAddressDevice(account, displayedAddress);
      await app.receive.expectReceivePageIsDisplayed({
        tickerName: account.currency.ticker,
        accountName: account.accountName,
      });
      await app.receive.expectAddressIsCorrect(displayedAddress);
    });
  });
}
