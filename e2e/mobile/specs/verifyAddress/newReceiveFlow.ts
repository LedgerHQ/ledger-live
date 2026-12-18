import { AccountType } from "@ledgerhq/live-e2e-shared/enum/Account";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { overrideLiveConfig } from "@e2e/bridge/server";
import type { TestMetaOptions } from "@e2e/models/testOptions";
import { FF_NEW_RECEIVE_FLOW } from "@e2e/utils/featureFlagUtils";

type ReceiveFlowTestOptions = TestMetaOptions & {
  account: AccountType;
  /** Live config keys applied before the app init. */
  liveConfigOverrides?: Record<string, unknown>;
  /** Seed the account with its derivation scheme. */
  useScheme?: boolean;
};

type ReceiveFlowCopyTestOptions = ReceiveFlowTestOptions & {
  /** The Copy tile reads this once the address is copied. */
  copiedLabel: string;
};

/** The base userdata marks the first-use verify hint as seen, as it dims the screen. */
const VERIFY_HINT_UNSEEN = { receiveVerifyHint: { hasSeenReceiveVerifyHint: false } };

async function initReceiveFlowApp(
  account: AccountType,
  options?: {
    verifyHintUnseen?: boolean;
    liveConfigOverrides?: Record<string, unknown>;
    useScheme?: boolean;
  },
) {
  if (options?.liveConfigOverrides) await overrideLiveConfig(options.liveConfigOverrides);
  await app.init({
    speculosApp: account.currency.speculosApp,
    appState: options?.verifyHintUnseen ? VERIFY_HINT_UNSEEN : undefined,
    cliCommands: [liveDataCommand(account, { useScheme: options?.useScheme })],
    featureFlags: FF_NEW_RECEIVE_FLOW,
  });
  await app.mainNavigation.waitForWallet40Ready();
}

async function openReceiveFromAccount(account: AccountType) {
  await app.portfolio.openCryptoAddresses();
  await app.common.goToAccountByName(account.accountName);
  await app.account.tapReceive();
}

export function runReceiveFlowVerifyTest(options: ReceiveFlowTestOptions) {
  const { account, tmsLinks, tags, liveConfigOverrides, useScheme } = options;
  setTeamOwner(Team.WALLET_XP, { folder: TestFolder.RECEIVE });
  describe("New receive flow - verify", () => {
    beforeAll(async () => {
      await initReceiveFlowApp(account, { liveConfigOverrides, useScheme });
    });

    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it(`[${account.currency.testLabel}] - Verify the address on the device`, async () => {
      await openReceiveFromAccount(account);
      await app.receive.expectAddressShown();
      const displayedAddress = await app.receive.getAddressDisplayed();
      await app.receive.tapVerify();
      await app.speculos.expectValidAddressDevice(account, displayedAddress);
      await app.receive.expectAddressSecurelyDisplayed();
      await app.receive.closeAddressSecurelyDisplayed();
      await app.receive.expectAddress(displayedAddress);
    });
  });
}

export function runReceiveFlowCopyTest(options: ReceiveFlowCopyTestOptions) {
  const { account, copiedLabel, tmsLinks, tags } = options;
  setTeamOwner(Team.WALLET_XP, { folder: TestFolder.RECEIVE });
  describe("New receive flow - copy", () => {
    beforeAll(async () => {
      await initReceiveFlowApp(account, { verifyHintUnseen: true });
    });

    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it(`[${account.currency.testLabel}] - Dismiss the verify hint and copy the address`, async () => {
      await openReceiveFromAccount(account);
      await app.receive.expectAddressScreenDisplayed();
      await app.receive.expectVerifyHintVisible();
      await app.receive.dismissVerifyHint();
      await app.receive.expectVerifyHintHidden();
      await app.receive.expectAddressShown();
      await app.receive.copyAddress();
      await app.receive.expectCopyTileLabel(copiedLabel);
    });
  });
}

export function runReceiveFlowHelpTest(options: ReceiveFlowTestOptions) {
  const { account, tmsLinks, tags } = options;
  setTeamOwner(Team.WALLET_XP, { folder: TestFolder.RECEIVE });
  describe("New receive flow - help", () => {
    beforeAll(async () => {
      await initReceiveFlowApp(account);
    });

    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it(`[${account.currency.testLabel}] - Open the help sheet`, async () => {
      await openReceiveFromAccount(account);
      await app.receive.expectAddressShown();
      await app.receive.openHelpSheet();
      await app.receive.expectHelpQuestionVisible("receiveFromExchange");
      await app.receive.expectHelpQuestionVisible("receiveSecurely");
    });
  });
}

export function runReceiveFlowMemoTest(options: ReceiveFlowTestOptions) {
  const { account, tmsLinks, tags } = options;
  setTeamOwner(Team.WALLET_XP, { folder: TestFolder.RECEIVE });
  describe("New receive flow - memo", () => {
    beforeAll(async () => {
      await initReceiveFlowApp(account);
    });

    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it(`[${account.currency.testLabel}] - Memo card`, async () => {
      await openReceiveFromAccount(account);
      await app.receive.expectAddressShown();
      await app.receive.expectMemoCard();
      await app.receive.openMemoCard();
      await app.receive.closeMemoSheet();
      await app.receive.expectAddressShown();
    });
  });
}

export function runReceiveFlowDeeplinkTest(options: ReceiveFlowTestOptions) {
  const { account, tmsLinks, tags } = options;
  setTeamOwner(Team.WALLET_XP, { folder: TestFolder.RECEIVE });
  describe("New receive flow - deeplink", () => {
    beforeAll(async () => {
      await initReceiveFlowApp(account);
    });

    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));
    it(`[${account.currency.testLabel}] - Receive from a deeplink`, async () => {
      await app.receive.receiveViaDeeplink(account.currency.id);
      await app.modularDrawer.selectAccount(account.accountName);
      await app.receive.expectAddressShown();
    });
  });
}
