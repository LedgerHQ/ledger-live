import { resolve as resolvePath } from "node:path";
import test from "tests/fixtures/common";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { liveDataWithAddressCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { acquireExclusiveLock, type Lease } from "@ledgerhq/live-e2e-shared/exclusiveLock";
import {
  DEFAULT_LOAN,
  ensureRepayTestPrecondition,
  ensureWithdrawReadyForUi,
  resetLoanState,
  waitForLoanOutcome,
} from "@ledgerhq/live-e2e-shared/borrow/borrowSetup";
import {
  FF_BORROW_DESKTOP,
  FF_ANALYTICS_OPTIN_DISABLED,
  FF_ENTRY_POINTS_SERVICES_BORROW,
  FF_ENTRY_POINTS_SERVICES_DISABLED,
} from "tests/utils/featureFlagUtils";
import { buildTags } from "tests/utils/tagsUtils";
import { EXCLUSIVE_LOCK_FIXTURE_TIMEOUT, exclusiveLockFor } from "tests/utils/exclusiveLock";

test.describe.configure({ mode: "default" });

const coldStartAccount = Account.ETH_1;
const openLoanAccount = Account.ETH_4;
const NANO_APP_CATALOG = resolvePath(__dirname, "../artifacts/appVersion/nano-app-catalog.json");

const BORROW_HOOK_TIMEOUT_MS = 600_000 + EXCLUSIVE_LOCK_FIXTURE_TIMEOUT;
const BORROW_TEST_TIMEOUT_MS = 480_000;

// This file runs in default mode, so Playwright holds the loan lock for the whole file.
const loanLock = exclusiveLockFor({ broadcastAccounts: [openLoanAccount] });

type HoldLoanAccountOptions = {
  flowName: string;
  prepare: () => Promise<void>;
  prepareTimeoutMs?: number;
};

/**
 * Holds the loan account from `prepare` until the loan is reset after the tests, so no other CI
 * machine changes the loan in between. The tests therefore take no exclusive lock of their own.
 */
const holdLoanAccount = (options: HoldLoanAccountOptions) => {
  const { flowName, prepare, prepareTimeoutMs = BORROW_HOOK_TIMEOUT_MS } = options;
  let lease: Lease | undefined;

  test.beforeAll(async () => {
    test.setTimeout(prepareTimeoutMs);
    lease = await acquireExclusiveLock([openLoanAccount], `desktop borrow ${flowName}`, {
      allowNested: true,
    });
    await prepare();
  });

  test.afterAll(async () => {
    if (!lease) return;
    test.setTimeout(BORROW_HOOK_TIMEOUT_MS);
    try {
      await resetLoanState({ nanoAppCatalogPath: NANO_APP_CATALOG });
    } finally {
      await lease.release();
    }
  });
};

const coldStartTags = buildTags({ currencyId: coldStartAccount.currency.id });

const borrowOnChainTags = buildTags({
  currencyId: openLoanAccount.currency.id,
  skipLNS: true,
});

const borrowOnChainFixture = {
  teamOwner: Team.EARN,
  env: {
    SWAP_DISABLE_APPS_INSTALL: "true",
  },
  speculosApp: openLoanAccount.currency.speculosApp,
  featureFlags: {
    ...FF_ANALYTICS_OPTIN_DISABLED,
    ...FF_BORROW_DESKTOP,
    ...FF_ENTRY_POINTS_SERVICES_BORROW,
  },
};

const useBorrowOnChain = (flowName: string): void => {
  test.skip(
    process.env.DISABLE_TRANSACTION_BROADCAST !== "0",
    `${flowName} requires broadcast to be enabled — run on manual Desktop E2E with enable_broadcast`,
  );

  test.skip(
    process.env.E2E_PRIMARY_DEVICE === "false",
    `${flowName} runs on the primary device leg only — parallel legs share ${openLoanAccount.accountName} and would collide on its nonce`,
  );

  test.use({
    ...borrowOnChainFixture,
    cliCommandsOnApp: [
      [
        {
          app: openLoanAccount.currency.speculosApp,
          cmd: liveDataWithAddressCommand(openLoanAccount),
        },
      ],
      { scope: "test" },
    ],
  });
};

test.describe("Borrow", () => {
  test.use({
    teamOwner: Team.EARN,
    // Isolated seed with a single ETH account — never used for borrow, so cold start is stable in CI.
    userdata: "speculos-x-other-account",
  });

  test.describe("Services entry points disabled", () => {
    test.use({
      featureFlags: {
        ...FF_ANALYTICS_OPTIN_DISABLED,
        ...FF_BORROW_DESKTOP,
        ...FF_ENTRY_POINTS_SERVICES_DISABLED,
      },
    });

    test(
      `[${coldStartAccount.currency.testLabel}] - Borrow entry point from portfolio shows the crypto loan modal`,
      {
        tag: coldStartTags,
        annotation: { type: "TMS", description: "B2CQA-6062" },
      },
      async ({ app }) => {
        await app.mainNavigation.openTargetFromMainNavigation("home");
        await app.portfolio.expectBorrowEntryPointVisible();

        await app.borrow.goAndWaitForBorrowColdStart(async () =>
          app.portfolio.clickBorrowEntryPoint(),
        );

        await app.borrow.verifyIntroModalVisible();
      },
    );
  });

  test.describe("Services entry points enabled", () => {
    test.use({
      featureFlags: {
        ...FF_ANALYTICS_OPTIN_DISABLED,
        ...FF_BORROW_DESKTOP,
        ...FF_ENTRY_POINTS_SERVICES_BORROW,
      },
    });

    test(
      `[${coldStartAccount.currency.testLabel}] - Borrow services entry point from portfolio shows the crypto loan modal`,
      {
        tag: coldStartTags,
        annotation: { type: "TMS", description: "B2CQA-6062" },
      },
      async ({ app }) => {
        await app.mainNavigation.openTargetFromMainNavigation("home");
        await app.portfolio.expectServicesEntryPointVisible("borrow");

        await app.borrow.goAndWaitForBorrowColdStart(async () =>
          app.portfolio.clickServicesEntryPoint("borrow"),
        );

        await app.borrow.verifyIntroModalVisible();
      },
    );
  });
});

test.describe("Borrow", { lock: loanLock.names }, () => {
  useBorrowOnChain("Open loan flow");
  holdLoanAccount({
    flowName: "open loan",
    prepare: () => resetLoanState({ nanoAppCatalogPath: NANO_APP_CATALOG }),
  });

  test(
    `[${openLoanAccount.currency.testLabel}] - Borrow simulates a loan and completes the open-loan execution`,
    {
      tag: borrowOnChainTags,
      annotation: { type: "TMS", description: "B2CQA-6065" },
    },
    async ({ app }) => {
      test.setTimeout(BORROW_TEST_TIMEOUT_MS);

      await app.mainNavigation.openTargetFromMainNavigation("home");
      await app.portfolio.expectServicesEntryPointVisible("borrow");

      await app.borrow.goAndWaitForBorrowToBeReady(async () =>
        app.portfolio.clickServicesEntryPoint("borrow"),
      );

      await app.borrow.dismissIntroModalIfVisible();
      await app.borrow.typeLoanAmount(DEFAULT_LOAN);
      await app.borrow.clickContinue();
      await app.borrow.expectExecutionFlowVisible();

      if (await app.borrow.completeGiveApprovalIfRequired()) {
        await app.borrow.completeHostDeviceSignature(async () => {
          await app.speculos.signTokenApproval();
        });
        await app.borrow.expectApprovalStepCompleted();
      }

      await app.borrow.clickAuthorizeDepositing();
      await app.borrow.clickSignSummaryContinue();
      await app.speculos.acceptEnableTransactionCheck();
      await app.borrow.waitForHostDeviceValidation();
      await app.speculos.signEvmContractTransaction();
      await app.borrow.waitForHostSignModalClosed();
      await app.borrow.expectDepositStepCompleted();

      await app.borrow.clickAuthorizeBorrowing();
      await app.borrow.clickSignSummaryContinue();
      await app.speculos.acceptEnableTransactionCheck();
      await app.borrow.waitForHostDeviceValidation();
      await app.speculos.signEvmContractTransaction();
      await app.borrow.waitForHostSignModalClosed();
      await app.borrow.expectBorrowStepCompleted();

      await app.borrow.expectLoanSuccess();
      await waitForLoanOutcome("opened");
    },
  );
});

test.describe("Borrow", { lock: loanLock.names }, () => {
  useBorrowOnChain("Repay flow");
  holdLoanAccount({
    flowName: "repay",
    prepare: () => ensureRepayTestPrecondition({ nanoAppCatalogPath: NANO_APP_CATALOG }),
    prepareTimeoutMs: BORROW_HOOK_TIMEOUT_MS * 2,
  });

  test(
    `[${openLoanAccount.currency.testLabel}] - Borrow hot start opens the repay modal and completes full repay`,
    {
      tag: borrowOnChainTags,
      annotation: { type: "TMS", description: "B2CQA-6073" },
    },
    async ({ app }) => {
      test.setTimeout(BORROW_TEST_TIMEOUT_MS);

      await app.mainNavigation.openTargetFromMainNavigation("home");
      await app.portfolio.expectServicesEntryPointVisible("borrow");

      await app.borrow.goAndWaitForBorrowHotStart(async () =>
        app.portfolio.clickServicesEntryPoint("borrow"),
      );

      await app.borrow.clickActiveLoanDashboardRow();
      await app.borrow.clickRepay();
      await app.borrow.submitRepayInFull();

      if (await app.borrow.completeRepayGiveApprovalIfRequired()) {
        await app.borrow.completeHostDeviceSignature(async () => {
          await app.speculos.signTokenApproval();
        });
        await app.borrow.expectRepayApprovalStepCompleted();
      }

      const signRepayOnDevice = async () => {
        await app.speculos.acceptEnableTransactionCheck();
        await app.speculos.signEvmContractTransaction();
      };

      await app.borrow.clickAuthorizeRepay();
      await app.borrow.completeHostDeviceSignature(signRepayOnDevice);

      if (await app.borrow.clickExecutionTryAgainIfVisible()) {
        await app.borrow.clickAuthorizeRepay();
        await app.borrow.completeHostDeviceSignature(signRepayOnDevice);
      }

      await app.borrow.expectRepayExecutionCompleted();
      await app.borrow.expectRepaySuccess();
      await waitForLoanOutcome("repaid");
    },
  );
});

test.describe("Borrow", { lock: loanLock.names }, () => {
  useBorrowOnChain("Withdraw flow");
  holdLoanAccount({
    flowName: "withdraw",
    prepare: () => ensureWithdrawReadyForUi({ nanoAppCatalogPath: NANO_APP_CATALOG }),
    prepareTimeoutMs: BORROW_HOOK_TIMEOUT_MS * 2,
  });

  test(
    `[${openLoanAccount.currency.testLabel}] - Borrow hot start routes a repaid loan to withdraw and completes collateral withdrawal`,
    {
      tag: borrowOnChainTags,
      annotation: { type: "TMS", description: "B2CQA-6080" },
    },
    async ({ app }) => {
      test.setTimeout(BORROW_TEST_TIMEOUT_MS);

      await app.mainNavigation.openTargetFromMainNavigation("home");
      await app.portfolio.expectServicesEntryPointVisible("borrow");

      await app.borrow.goAndWaitForBorrowHotStart(async () =>
        app.portfolio.clickServicesEntryPoint("borrow"),
      );

      await app.borrow.clickRepaidLoanDashboardRow();
      await app.borrow.clickWithdrawCollateral();

      const signContractOnDevice = async () => {
        await app.speculos.acceptEnableTransactionCheck();
        await app.speculos.signEvmContractTransaction();
      };

      await app.borrow.clickAuthorizeWithdraw();
      await app.borrow.completeHostDeviceSignature(signContractOnDevice);

      if (await app.borrow.clickExecutionTryAgainIfVisible()) {
        await app.borrow.clickAuthorizeWithdraw();
        await app.borrow.completeHostDeviceSignature(signContractOnDevice);
      }

      await app.borrow.expectWithdrawStepCompleted();

      await app.borrow.clickDeauthorizeBorrowing();
      await app.borrow.completeHostDeviceSignature(signContractOnDevice);
      await app.borrow.expectDeauthorizeBorrowingStepCompleted();

      await app.borrow.expectWithdrawSuccess();
      await app.borrow.clickBackToMyLoans();
      await waitForLoanOutcome("withdrawn");
    },
  );
});
