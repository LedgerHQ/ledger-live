import {
  CONTACT_ADDRESS_DATASET,
  CONTACTS_ETHEREUM_APP_VERSION,
  CONTACTS_OS_VERSION_BY_MODEL,
  SEEDED_CONTACT_NAMES,
  createSeededContactGroups,
  generateContactName,
} from "@ledgerhq/live-e2e-shared/contacts";
import { deviceUnderTest } from "@ledgerhq/live-e2e-shared/mockServer/devices";
import { withInstallHashes } from "@ledgerhq/live-e2e-shared/mockServer/installedApps";
import {
  disposeMockServerSession,
  provisionMockServerSession,
} from "@ledgerhq/live-e2e-shared/mockServer/session";
import { getSpeculosModel } from "@ledgerhq/live-e2e-shared/speculosAppVersion";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import type { LedgerSyncCliCommand } from "@ledgerhq/live-e2e-shared/ledgerSync/setup";
import { device } from "detox";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { describeIfNotNanoS, launchApp } from "@e2e/helpers/commonHelpers";
import { MockServerDevicePage } from "@e2e/page/mockServerDevice.page";
import {
  LEDGER_SYNC_FEATURE_FLAGS,
  cleanupLedgerSyncAfterAll,
  setupLedgerSyncSeed,
  verifyLedgerSyncEnvironment,
} from "@e2e/helpers/ledgerSyncHelpers";
import { TIMEOUT } from "@e2e/utils/timeouts";

import type { ApplicationOptions } from "@e2e/page/index";
import { CONTACTS_INTRODUCTION_DISMISSED_SETTINGS } from "@e2e/utils/userdata";
import type { PartialFeatures } from "@shared/feature-flags";
import type { TestMetaOptions } from "@e2e/models/testOptions";

// Pinned: the Contacts entry point lives on My Wallet, which the Q1 preset turns off.
const CONTACTS_FEATURE_FLAGS: PartialFeatures = {
  lwmContacts: {
    enabled: true,
    params: { newBadge: false, eligibleAddressFamilies: ["evm"] },
  },
  // Contacts gates every mutation behind a Ledger Sync status of exactly "ready", which needs both
  // this flag and a hydrated trustchain — see `useContactsLedgerSyncMutationGuard`.
  ...LEDGER_SYNC_FEATURE_FLAGS,
};

// skip-onboarding with the one-time Contacts introduction already dismissed.

const CONTACT_NAME = generateContactName();
const RENAMED_CONTACT_NAME = generateContactName();

function tagContactsScenario(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  setTeamOwner(Team.WALLET_XP);
  tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
  tags.forEach(tag => $Tag(tag));
}

async function addContactAndOpenIt(name: string) {
  await app.mainNavigation.openMyWallet();
  await app.myWallet.openContacts();
  await app.contacts.addContact(name);
  await app.contacts.expectSavedContactDisplayed(name);
  const contactRowId = await app.contacts.getSavedContactRowId(name);
  await app.contacts.openSavedContact(contactRowId);
  return contactRowId;
}

// i18n `contacts.addressCount_zero`.
const NO_ADDRESS_LABEL = "0 address";

// i18n `contacts.addressCount_one` / `contacts.addressCount_other`.
const addressCountLabel = (count: number) => `${count} ${count === 1 ? "address" : "addresses"}`;

const describeIfContactsDeviceSupported = (...args: Parameters<typeof describe>) =>
  CONTACTS_OS_VERSION_BY_MODEL[getSpeculosModel()]
    ? describe(...args)
    : describe.skip("[no contacts Ethereum build for this device] " + args[0], args[1]);

/** Boots the app already a member of a freshly created trustchain, skipping the activation UI. */
async function initApp(
  options: ApplicationOptions & { seedCommands?: LedgerSyncCliCommand[] } = {},
) {
  const { seedCommands, ...appOptions } = options;

  await verifyLedgerSyncEnvironment();
  await app.init({
    ...appOptions,
    settings: { ...CONTACTS_INTRODUCTION_DISMISSED_SETTINGS, ...appOptions.settings },
    speculosApp: appOptions.speculosApp ?? AppInfos.LS,
    featureFlags: { ...CONTACTS_FEATURE_FLAGS, ...appOptions.featureFlags },
    cliCommands: appOptions.cliCommands ?? [
      ...app.ledgerSync.initializeEmptyTrustchain(),
      ...(seedCommands ?? []),
      userdataPath => app.ledgerSync.saveTrustchainToUserdata(userdataPath),
    ],
  });
  await app.mainNavigation.waitForWallet40Ready();
}

async function initAppWithContactDevice() {
  const trustchainCommands = [
    ...app.ledgerSync.initializeEmptyTrustchain(),
    (userdataPath?: string) => app.ledgerSync.saveTrustchainToUserdata(userdataPath),
  ];

  await initApp({
    speculosApp: AppInfos.ETHEREUM_CONTACTS,
    cliCommands: [],
    cliCommandsOnApp: trustchainCommands.map(cmd => ({ app: AppInfos.LS, cmd })),
  });
}

/**
 * B2CQA-6238. Speculos is used to create the trustchain the app boots into, not to confirm anything
 * in the test itself: Contacts blocks create/rename/delete until Ledger Sync reports "ready", and
 * pre-seeding is what gets it there without the in-app activation prompt.
 */
export function runCreateRenameDeleteContactTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  describeIfNotNanoS("Contacts", () => {
    setupLedgerSyncSeed();
    cleanupLedgerSyncAfterAll();

    beforeAll(async () => {
      await initApp();
    });

    setTeamOwner(Team.WALLET_XP);
    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));

    it("Create, rename and delete a contact without an address", async () => {
      await app.mainNavigation.openMyWallet();
      await app.myWallet.openContacts();
      await app.contacts.expectMeContactDisplayed();
      await app.contacts.expectMeAddressCount(NO_ADDRESS_LABEL);

      await app.contacts.addContact(CONTACT_NAME);

      await app.contacts.expectSavedContactDisplayed(CONTACT_NAME);
      await app.contacts.expectSavedContactAddressCount({
        name: CONTACT_NAME,
        expectedLabel: NO_ADDRESS_LABEL,
      });

      // Resolved before the rename: the row id survives it, the name does not.
      const contactRowId = await app.contacts.getSavedContactRowId(CONTACT_NAME);

      await app.contacts.openSavedContact(contactRowId);
      await app.contacts.detail.expectName(CONTACT_NAME);
      await app.contacts.detail.expectNoAddresses();

      await app.contacts.detail.renameContact(RENAMED_CONTACT_NAME);
      await app.contacts.detail.expectName(RENAMED_CONTACT_NAME);

      await app.common.goToPreviousPage();
      await app.contacts.expectScreenVisible();
      await app.contacts.expectSavedContactRowName({
        rowId: contactRowId,
        name: RENAMED_CONTACT_NAME,
      });

      await app.contacts.deleteContact(contactRowId);

      await app.contacts.expectScreenVisible();
      await app.contacts.expectSavedContactRemoved(contactRowId);
      await app.contacts.expectEmptyState();
    });
  });
}

/**
 * B2CQA-6240. Contacts are pulled from a pre-seeded Ledger Sync document rather than created in
 * the UI, so browse/search starts from a populated list the app must sort alphabetically.
 */
export function runBrowseAndSearchContactsTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  describeIfNotNanoS("Contacts", () => {
    setupLedgerSyncSeed();
    cleanupLedgerSyncAfterAll();

    beforeAll(async () => {
      await initApp({
        seedCommands: [app.ledgerSync.pushContactsToTrustchain(createSeededContactGroups())],
      });
    });

    setTeamOwner(Team.WALLET_XP);
    tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
    tags.forEach(tag => $Tag(tag));

    it("Browse and search contacts", async () => {
      const sortedContactNames = SEEDED_CONTACT_NAMES.toSorted((left, right) =>
        left.localeCompare(right),
      );
      const firstContactName = sortedContactNames[0];
      const searchedContactName = sortedContactNames[sortedContactNames.length - 3];

      await app.mainNavigation.openMyWallet();
      await app.myWallet.openContacts();
      await app.contacts.expectSavedContactDisplayed(firstContactName);
      await app.contacts.expectMeContactDisplayed();
      await app.contacts.expectSavedContactsInOrder(sortedContactNames);

      await app.contacts.search(searchedContactName);
      await app.contacts.expectSavedContactDisplayed(searchedContactName);
      await app.contacts.expectSavedContactNotDisplayed(firstContactName);
      await app.contacts.expectMeContactHidden();

      const contactRowId = await app.contacts.getSavedContactRowId(searchedContactName);
      await app.contacts.openSavedContact(contactRowId);
      await app.contacts.detail.expectName(searchedContactName);

      await app.common.goToPreviousPage();
      await app.contacts.expectScreenVisible();
      await app.contacts.clearSearch();
      await app.contacts.expectMeContactDisplayed();
      await app.contacts.expectSavedContactsInOrder(sortedContactNames);
    });
  });
}

// On-device rename leaves the Ethereum app for the dashboard, which ends a Speculos session.
const CONTACTS_APP_CATALOG_PROVIDER = 4;
const REGISTER_DEVICE_PROMPT_ID = "contacts-register-external-address-continue-on-device";
const ETHEREUM_ADDRESS = CONTACT_ADDRESS_DATASET.find(
  row => row.networkId === "ethereum" && !row.isEns,
);

export function runRenameContactOnDeviceTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  describeIfContactsDeviceSupported("Contacts - rename with an address (mock server)", () => {
    if (!ETHEREUM_ADDRESS) {
      throw new Error("No Ethereum address in the contact dataset");
    }

    setupLedgerSyncSeed();
    cleanupLedgerSyncAfterAll();

    let mockServer: MockServerDevicePage;
    let session: { baseUrl: string; token: string } | undefined;

    beforeAll(async () => {
      const contactsOsVersion = CONTACTS_OS_VERSION_BY_MODEL[getSpeculosModel()];
      if (!contactsOsVersion) {
        throw new Error("No contacts firmware is published for this device");
      }

      const deviceConfig = deviceUnderTest();
      const apps = (
        await withInstallHashes(
          deviceConfig.modelId,
          [{ name: AppInfos.ETHEREUM.name, version: CONTACTS_ETHEREUM_APP_VERSION }],
          { firmware: contactsOsVersion, provider: CONTACTS_APP_CATALOG_PROVIDER },
        )
      ).map(appVersion => {
        if (!appVersion.version) throw new Error(`App "${appVersion.name}" has no version`);
        return { name: appVersion.name, version: appVersion.version, hash: appVersion.hash };
      });
      const { modelId, ...config } = {
        ...deviceConfig,
        firmware_version: contactsOsVersion,
        apps,
      };
      session = await provisionMockServerSession([config]);
      mockServer = new MockServerDevicePage(session);

      const port = await launchApp({
        newInstance: true,
        launchArgs: {
          mockServerUrl: session.baseUrl,
          mockServerToken: session.token,
          mockServerModel: modelId,
          forceProvider: String(CONTACTS_APP_CATALOG_PROVIDER),
        },
      });
      await device.reverseTcpPort(port);
      await verifyLedgerSyncEnvironment();

      const trustchainCommands = [
        ...app.ledgerSync.initializeEmptyTrustchain(),
        (userdataPath?: string) => app.ledgerSync.saveTrustchainToUserdata(userdataPath),
      ];
      await app.init({
        settings: CONTACTS_INTRODUCTION_DISMISSED_SETTINGS,
        featureFlags: CONTACTS_FEATURE_FLAGS,
        cliCommands: [],
        cliCommandsOnApp: trustchainCommands.map(cmd => ({ app: AppInfos.LS, cmd })),
      });
      await app.common.removeSpeculos();
      await app.mainNavigation.waitForWallet40Ready();
    });

    afterAll(async () => {
      if (!session) return;
      try {
        await disposeMockServerSession(session);
      } catch {
        // The session expires on its own. A failed dispose must not hide the spec result.
      }
    });

    tagContactsScenario({ tmsLinks, tags });

    it("Register an address and rename the contact on the device", async () => {
      const contactRowId = await addContactAndOpenIt(CONTACT_NAME);
      await app.contacts.detail.expectName(CONTACT_NAME);
      await app.contacts.detail.expectNoAddresses();

      await app.contacts.detail.openAddAddress();
      await app.contacts.detail.enterAddress(ETHEREUM_ADDRESS);

      // iOS Workaround: the mock device sheet never goes idle - disable sync for remainder of the spec
      await app.common.disableSynchronizationForiOS();
      await app.contacts.detail.tapAddressNameContinue();
      await mockServer.confirmDeviceIntent(REGISTER_DEVICE_PROMPT_ID);
      await app.contacts.detail.expectAddressSaved({
        address: ETHEREUM_ADDRESS.savedValue,
        networkId: ETHEREUM_ADDRESS.networkId,
      });

      await mockServer.mockDashboardRename();
      await app.contacts.detail.renameContact(RENAMED_CONTACT_NAME);
      await app.contacts.detail.expectName(RENAMED_CONTACT_NAME, TIMEOUT.xxlarge);
      await app.contacts.detail.expectRenameDeviceSheetClosed();
      await mockServer.dismissDeviceCompletionStatus();

      await app.contacts.detail.deleteContact();
      await app.contacts.expectScreenVisible(TIMEOUT.xxlarge);
      await app.contacts.expectSavedContactRemoved(contactRowId);
      await app.contacts.expectEmptyState();
    });
  });
}

export function runCreateDeleteContactWithAddressesTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  describeIfContactsDeviceSupported("Contacts", () => {
    setupLedgerSyncSeed();
    cleanupLedgerSyncAfterAll();

    beforeAll(async () => {
      await initAppWithContactDevice();
    });

    tagContactsScenario({ tmsLinks, tags });

    it("Create and delete a contact with addresses", async () => {
      const contactRowId = await addContactAndOpenIt(CONTACT_NAME);

      for (const [index, addressData] of CONTACT_ADDRESS_DATASET.entries()) {
        await app.contacts.detail.addAddress(addressData);
        await app.speculos.confirmContactAction();
        await app.contacts.detail.expectAddressSaved({
          address: addressData.savedValue,
          networkId: addressData.networkId,
        });
        await app.contacts.detail.expectAddressLabel({
          address: addressData.savedValue,
          expectedLabel: addressData.addressLabel,
        });
        await app.contacts.detail.expectAddressCount(addressCountLabel(index + 1));
      }

      const remainingAddressCount = addressCountLabel(CONTACT_ADDRESS_DATASET.length - 1);
      const [addressToDelete] = CONTACT_ADDRESS_DATASET;
      await app.contacts.detail.deleteAddress(addressToDelete.savedValue);
      await app.contacts.detail.expectAddressCount(remainingAddressCount);

      await app.common.goToPreviousPage();
      await app.contacts.expectScreenVisible();
      await app.contacts.expectSavedContactRowName({ rowId: contactRowId, name: CONTACT_NAME });
      await app.contacts.expectSavedContactAddressCount({
        name: CONTACT_NAME,
        expectedLabel: remainingAddressCount,
      });

      await app.contacts.deleteContact(contactRowId);
      await app.contacts.expectScreenVisible();
      await app.contacts.expectSavedContactRemoved(contactRowId);
      await app.contacts.expectEmptyState();
    });
  });
}
