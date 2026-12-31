import { setEnv } from "@shared/env";
import { TEST_TIMEOUT } from "@e2e/utils/timeouts";
import { DelegateType } from "@ledgerhq/live-e2e-shared/models/Delegate";
import type { Account as AccountType } from "@ledgerhq/live-e2e-shared/enum/Account";
import { coinTeamOwner } from "@ledgerhq/live-e2e-shared/data/coinTeamOwner";
import { TestFolder } from "@ledgerhq/live-e2e-shared/enum/TestFolder";
import {
  MINA_DELEGATION_PAIR,
  MINA_PAIR_SETTLE_TIMEOUT_MS,
  MINA_REDELEGATION_ACCOUNT,
  pickMinaAccountToDelegate,
  pickMinaAccountToUndelegate,
  pickMinaRedelegation,
  pickMinaValidator,
} from "@ledgerhq/live-e2e-shared/families/minaStakingState";
import { BroadcastFlow } from "@e2e/helpers/broadcastRotation";
import { verifyAppValidationStakeInfo, verifyStakeOperationDetailsInfo } from "@e2e/models/stake";
import {
  FF_BABYLON_STAKING_ENABLED,
  FF_MINA_STAKING_ENABLED,
  FF_SOL_EARN_STAKING_DISABLED,
  FF_TEZOS_STAKING_ENABLED,
} from "@e2e/utils/featureFlagUtils";
import type { PartialFeatures } from "@shared/feature-flags";
import { getCurrencyManagerApp } from "@e2e/models/currencies";
import { setTeamOwner } from "@e2e/helpers/allure/allure-helper";
import { describeIfNanoSSupports, describeIfNotNanoS } from "@e2e/helpers/commonHelpers";
import { declareBroadcastAccounts, declareLiveStateAccounts } from "@e2e/helpers/exclusiveLock";
import type { TestMetaOptions } from "@e2e/models/testOptions";

const DELEGATE_FEATURE_FLAGS = new Map<string, PartialFeatures>([
  [Currency.BABY.id, FF_BABYLON_STAKING_ENABLED],
  [Currency.SOL.id, FF_SOL_EARN_STAKING_DISABLED],
]);

const beforeAllFunction = async (delegation: DelegateType, featureFlags?: PartialFeatures) => {
  await app.init({
    speculosApp: delegation.account.currency.speculosApp,
    cliCommands: [liveDataWithAddressCommand(delegation.account)],
    featureFlags,
  });

  await app.mainNavigation.waitForWallet40Ready();
};

type DelegateTestOptions = TestMetaOptions & { delegation: DelegateType };

type RunDelegateTestOptions = DelegateTestOptions & { skipLNS?: boolean };

export function runDelegateTest(options: RunDelegateTestOptions) {
  const { delegation, tmsLinks, tags, skipLNS } = options;
  declareBroadcastAccounts(delegation.account);
  setTeamOwner(coinTeamOwner(delegation.account.currency.id), { folder: TestFolder.DELEGATE });
  tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
  tags.forEach(tag => $Tag(tag));
  const describeOnDevice = skipLNS
    ? describeIfNotNanoS
    : describeIfNanoSSupports(delegation.account.currency.id);
  describeOnDevice("Delegate", () => {
    beforeAll(async () => {
      await beforeAllFunction(
        delegation,
        DELEGATE_FEATURE_FLAGS.get(delegation.account.currency.id),
      );
    });

    it(`[${delegation.account.currency.testLabel}] - Delegate`, async () => {
      let fees;
      const amountWithCode = delegation.amount + " " + delegation.account.currency.ticker;
      const currencyId =
        getCurrencyManagerApp(delegation.account.currency.id) ?? delegation.account.currency.id;

      if (delegation.account.currency.name == Currency.INJ.name) {
        await app.speculos.activateExpertMode();
      }

      await app.portfolio.openCryptoAddresses();

      await app.common.goToAccountByName(delegation.account.accountName);
      await app.account.tapEarn();

      await app.stake.dismissDelegationStart(currencyId);
      // Osmosis, Babylon and MultiversX have no pre-selected validator: pick it after the amount.
      if (
        delegation.account.currency.name === Currency.MULTIVERS_X.name ||
        delegation.account.currency.name === Currency.OSMO.name ||
        delegation.account.currency.name === Currency.BABY.name
      ) {
        await app.stake.setAmount({ currencyId, amount: delegation.amount });
        await app.stake.validateAmount(currencyId);
        await app.stake.selectValidator({ currencyId, provider: delegation.provider });
      } else if (delegation.account.currency.name !== Currency.ADA.name) {
        await app.stake.setAmount({ currencyId, amount: delegation.amount });
        await app.stake.validateAmount(currencyId);
      } else {
        await app.stake.selectValidator({ currencyId, provider: delegation.provider });
        await app.stake.verifyFeesVisible(currencyId);
        fees = await app.stake.getDisplayedFees(currencyId);
      }
      await app.stake.expectProvider({ currencyId, provider: delegation.provider });
      await app.stake.summaryContinue(currencyId);

      await verifyAppValidationStakeInfo({ delegation, amountWithCode, fees });
      await app.speculos.signDelegationTransaction(delegation);
      await app.common.successViewDetails();

      await verifyStakeOperationDetailsInfo({ delegation, amountWithCode, fees });
    });
  });
}

export function runSuiDelegateTest(options: DelegateTestOptions) {
  const { delegation, tmsLinks, tags } = options;
  declareBroadcastAccounts(delegation.account);
  setTeamOwner(coinTeamOwner(delegation.account.currency.id), { folder: TestFolder.DELEGATE });
  tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
  tags.forEach(tag => $Tag(tag));
  describeIfNanoSSupports(delegation.account.currency.id)("Delegate", () => {
    beforeAll(async () => {
      await beforeAllFunction(delegation);
    });

    it(`[${delegation.account.currency.testLabel}] - Delegate`, async () => {
      const amountWithCode = delegation.amount + " " + delegation.account.currency.ticker;
      const currencyId = delegation.account.currency.id;

      await app.portfolio.openCryptoAddresses();
      await app.common.goToAccountByName(delegation.account.accountName);
      await app.account.tapEarn();

      await app.stake.dismissDelegationStart(currencyId);
      await app.stake.setAmount({ currencyId, amount: delegation.amount });
      await app.stake.validateAmount(currencyId);
      await app.stake.summaryContinue(currencyId);

      await verifyAppValidationStakeInfo({ delegation, amountWithCode });
      await app.speculos.signDelegationTransaction(delegation);
      await app.common.successViewDetails();

      await verifyStakeOperationDetailsInfo({ delegation, amountWithCode });
    });
  });
}

export function runSuiUndelegateTest(options: DelegateTestOptions) {
  const { delegation, tmsLinks, tags } = options;
  declareBroadcastAccounts(delegation.account);
  declareLiveStateAccounts(delegation.account);
  setTeamOwner(coinTeamOwner(delegation.account.currency.id), { folder: TestFolder.DELEGATE });
  tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
  tags.forEach(tag => $Tag(tag));
  describeIfNanoSSupports(delegation.account.currency.id)("Undelegate", () => {
    beforeAll(async () => {
      await beforeAllFunction(delegation);
    });

    it(`[${delegation.account.currency.testLabel}] - Undelegate`, async () => {
      await app.portfolio.openCryptoAddresses();
      await app.common.goToAccountByName(delegation.account.accountName);

      const currencyId = delegation.account.currency.id;

      await app.undelegate.tapStakingRow(currencyId, 0);
      await app.undelegate.tapUnstakeAction(currencyId);
      await app.undelegate.enterAmount({ currencyId, amount: delegation.amount });
      await app.undelegate.continueFromAmount(currencyId);

      await app.speculos.signDelegationTransaction(delegation);
      await app.common.successViewDetails();

      await app.operationDetails.waitForOperationDetails();
      await app.operationDetails.checkAccount(delegation.account.accountName);
      await app.operationDetails.checkTransactionType("UNDELEGATE");
    });
  });
}

/**
 * The delegate and undelegate pickers can wait for the pair to settle, which the default per-test
 * budget cannot absorb on top of the flow itself.
 */
const MINA_PAIR_TEST_TIMEOUT_MS = MINA_PAIR_SETTLE_TIMEOUT_MS + TEST_TIMEOUT;

const minaBeforeAll = (accounts: AccountType[]) => async () => {
  await app.init({
    speculosApp: Currency.MINA.speculosApp,
    // The address is resolved here, while the CLI still owns the device: the pickers read it back
    // from the account and never touch speculos themselves.
    cliCommands: accounts.map(account => liveDataWithAddressCommand(account)),
    featureFlags: FF_MINA_STAKING_ENABLED,
  });

  await app.mainNavigation.waitForWallet40Ready();
};

type StartMinaSpecOptions = TestMetaOptions & { flow: BroadcastFlow };

/**
 * The three mina flows share their accounts with the other mobile platform, so when both broadcast
 * in the same run each flow only runs on the platform that owns it, which keeps the two jobs from
 * building transactions on the same account and colliding on its nonce.
 */
function startMinaSpec(options: StartMinaSpecOptions) {
  const { tmsLinks, tags } = options;
  setTeamOwner(coinTeamOwner(Currency.MINA.id), { folder: TestFolder.DELEGATE });
  tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
  tags.forEach(tag => $Tag(tag));
  // Tests are skipped while waiting for LIVE-37757 to be done
  return describe.skip;
}

export function runMinaDelegateTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  const describeFlow = startMinaSpec({ flow: BroadcastFlow.MINA_DELEGATE, tmsLinks, tags });
  describeFlow("Delegate", () => {
    // Either account of the pair can be the free one, so both are seeded.
    beforeAll(minaBeforeAll(MINA_DELEGATION_PAIR));

    it(
      `[${Currency.MINA.testLabel}] - Delegate`,
      async () => {
        const { account } = await pickMinaAccountToDelegate();
        const validator = await pickMinaValidator();
        const delegation = new Delegate({
          account,
          amount: "N/A",
          provider: validator.name,
          validatorAddress: validator.address,
        });
        const amountWithCode = delegation.amount + " " + Currency.MINA.ticker;
        const currencyId = Currency.MINA.id;

        await app.portfolio.openCryptoAddresses();
        await app.common.goToAccountByName(account.accountName);
        await app.account.tapEarn();

        // Mina delegates the whole balance, so the flow opens on the validator list and has no
        // amount step.
        await app.stake.selectValidatorFromList(delegation.provider);
        await app.stake.expectProvider({ currencyId, provider: delegation.provider });
        await app.stake.summaryContinue(currencyId);

        await verifyAppValidationStakeInfo({ delegation, amountWithCode });
        await app.speculos.signDelegationTransaction(delegation);
        await app.common.successViewDetails();

        await verifyStakeOperationDetailsInfo({ delegation, amountWithCode });
      },
      MINA_PAIR_TEST_TIMEOUT_MS,
    );
  });
}

export function runMinaRedelegateTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  const describeFlow = startMinaSpec({ flow: BroadcastFlow.MINA_REDELEGATE, tmsLinks, tags });
  describeFlow("Redelegate", () => {
    beforeAll(minaBeforeAll([MINA_REDELEGATION_ACCOUNT]));

    it(
      `[${Currency.MINA.testLabel}] - Redelegate`,
      async () => {
        const { account, validatorAddress } = await pickMinaRedelegation();
        const validator = await pickMinaValidator(validatorAddress);
        const delegation = new Delegate({
          account,
          amount: "N/A",
          provider: validator.name,
          validatorAddress: validator.address,
        });
        const currencyId = Currency.MINA.id;

        await app.portfolio.openCryptoAddresses();
        await app.common.goToAccountByName(account.accountName);

        // Redelegating reopens the delegate flow on the validator list.
        await app.undelegate.tapStakingRow(currencyId);
        await app.undelegate.tapRedelegateAction(currencyId);
        await app.stake.selectValidatorFromList(delegation.provider);
        await app.stake.expectProvider({ currencyId, provider: delegation.provider });
        await app.stake.summaryContinue(currencyId);

        await app.speculos.signDelegationTransaction(delegation);
        await app.common.successViewDetails();

        await app.operationDetails.waitForOperationDetails();
        await app.operationDetails.checkAccount(account.accountName);
        await app.operationDetails.checkTransactionType("REDELEGATE");
      },
      MINA_PAIR_TEST_TIMEOUT_MS,
    );
  });
}

export function runMinaUndelegateTest(options: TestMetaOptions) {
  const { tmsLinks, tags } = options;
  const describeFlow = startMinaSpec({ flow: BroadcastFlow.MINA_UNDELEGATE, tmsLinks, tags });
  describeFlow("Undelegate", () => {
    // Either account of the pair can be the delegated one, so both are seeded.
    beforeAll(minaBeforeAll(MINA_DELEGATION_PAIR));

    it(
      `[${Currency.MINA.testLabel}] - Undelegate`,
      async () => {
        // Undelegating is a delegation to the account itself, so the account's own address is the
        // target the device renders and the speculos helper asserts against.
        const { account, address } = await pickMinaAccountToUndelegate();
        const delegation = new Delegate({
          account,
          amount: "N/A",
          provider: "N/A",
          validatorAddress: address,
        });

        await app.portfolio.openCryptoAddresses();
        await app.common.goToAccountByName(account.accountName);

        // Undelegating returns the whole balance, so the action prepares the transaction itself and
        // goes straight to the device.
        await app.undelegate.tapStakingRow(Currency.MINA.id);
        await app.undelegate.tapUnstakeAction(Currency.MINA.id);

        await app.speculos.signDelegationTransaction(delegation);
        await app.common.successViewDetails();

        await app.operationDetails.waitForOperationDetails();
        await app.operationDetails.checkAccount(account.accountName);
        await app.operationDetails.checkTransactionType("UNDELEGATE");
      },
      MINA_PAIR_TEST_TIMEOUT_MS,
    );
  });
}

export function runLockCelo(options: DelegateTestOptions) {
  const { delegation, tmsLinks, tags } = options;
  declareBroadcastAccounts(delegation.account);
  setTeamOwner(coinTeamOwner(delegation.account.currency.id), { folder: TestFolder.DELEGATE });
  tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
  tags.forEach(tag => $Tag(tag));
  describeIfNotNanoS("Delegate", () => {
    beforeAll(async () => {
      await beforeAllFunction(delegation);
    });

    it(`[${delegation.account.currency.testLabel}] - Lock`, async () => {
      const amountWithCode = delegation.amount + " " + delegation.account.currency.ticker;
      const currencyId = delegation.account.currency.id;

      await app.portfolio.openCryptoAddresses();

      await app.common.goToAccountByName(delegation.account.accountName);
      await app.account.tapEarn();

      await app.celoManageAssets.checkManagePage();
      await app.celoManageAssets.clickLock();
      await app.stake.setCeloLockAmount(delegation.amount);
      await app.stake.validateAmount(currencyId);

      await verifyAppValidationStakeInfo({ delegation, amountWithCode });
      await app.speculos.signDelegationTransaction(delegation);

      await app.common.successViewDetails();
      await verifyStakeOperationDetailsInfo({ delegation, amountWithCode });
    });
  });
}

export function runVoteCelo(options: DelegateTestOptions) {
  const { delegation, tmsLinks, tags } = options;
  declareBroadcastAccounts(delegation.account);
  setTeamOwner(coinTeamOwner(delegation.account.currency.id), { folder: TestFolder.DELEGATE });
  tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
  tags.forEach(tag => $Tag(tag));
  describeIfNotNanoS("Delegate", () => {
    beforeAll(async () => {
      await beforeAllFunction(delegation);
    });

    it(`[${delegation.account.currency.testLabel}] - Vote`, async () => {
      const amountWithCode = delegation.amount + " " + delegation.account.currency.ticker;

      await app.portfolio.openCryptoAddresses();
      await app.common.goToAccountByName(delegation.account.accountName);
      await app.account.tapEarn();

      await app.celoManageAssets.checkManagePage();
      await app.celoManageAssets.clickVote();
      const provider = await app.stake.selectFirstValidator(delegation.account.currency.id);
      const votedDelegation = { ...delegation, provider };

      await app.stake.openCeloVoteAmount();
      await app.stake.setCeloVoteAmount(delegation.amount);

      await app.stake.validateCeloVoteAmount();
      await app.stake.celoVoteSummaryContinue();

      await verifyAppValidationStakeInfo({ delegation: votedDelegation, amountWithCode });
      await app.speculos.signDelegationTransaction(votedDelegation);

      await app.common.successViewDetails();

      await verifyStakeOperationDetailsInfo({
        delegation: votedDelegation,
        amountWithCode,
        operationType: "VOTE",
      });
    });
  });
}

export function runDelegateTezos(options: DelegateTestOptions) {
  const { delegation, tmsLinks, tags } = options;
  setEnv("DISABLE_TRANSACTION_BROADCAST", true);
  setTeamOwner(coinTeamOwner(delegation.account.currency.id), { folder: TestFolder.DELEGATE });
  tags.forEach(tag => $Tag(tag));
  tmsLinks.forEach(tmsLink => $TmsLink(tmsLink));
  describe("Delegate", () => {
    beforeAll(async () => {
      await beforeAllFunction(delegation, FF_TEZOS_STAKING_ENABLED);
    });

    it(`[${delegation.account.currency.testLabel}] - Delegate`, async () => {
      const amountWithCode = delegation.amount + " " + delegation.account.currency.ticker;

      await app.speculos.goToSettings();
      await app.speculos.activateExpertMode();

      await app.portfolio.openCryptoAddresses();

      await app.common.goToAccountByName(delegation.account.accountName);
      await app.account.tapEarn();

      await app.tezosStake.startEarning();
      await app.tezosStake.continueFromDelegationSummary();

      await verifyAppValidationStakeInfo({ delegation, amountWithCode });
      await app.speculos.signDelegationTransaction(delegation);

      await app.tezosStake.verifyDelegationSuccess();
    });
  });
}
