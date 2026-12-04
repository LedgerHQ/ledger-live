import {
  NNS_CLEAR_FOLLOWING_AFTER_SECONDS,
  NNS_MAXIMUM_DISSOLVE_DELAY,
  SECONDS_IN_DAY,
} from "@ledgerhq/live-common/families/internet_computer/consts";
import {
  ageMultiplier,
  dissolveDelayMultiplier,
  getNeuronActionPermissions,
  getNeuronDissolveDurationSeconds,
  getSecondsTillVotingPowerExpires,
  isDeviceControlledNeuron,
  isNeuronDissolved,
  neuronCanAddHotKey,
  neuronCanBeSplit,
  neuronCanDisburse,
  neuronCanSpawn,
  neuronCanStakeMaturity,
  neuronCanVote,
  neuronDecidingVotingPower,
  neuronStake,
  neuronState,
} from "@ledgerhq/live-common/families/internet_computer/neuron";
import {
  getNeuronState,
  useCanTopUpNeuron,
  useICPPrincipal,
} from "@ledgerhq/live-common/families/internet_computer/react";
import {
  getIcpMinNeuronStake,
  getIcpTransferFee,
} from "@ledgerhq/live-common/families/internet_computer/tuning";
import { NeuronState } from "@ledgerhq/live-common/families/internet_computer/types";
import React from "react";
import { Trans, useTranslation } from "react-i18next";
import { TrackScreen } from "@shared/analytics-react";
import Box from "~/renderer/components/Box";
import CopyWithFeedback from "~/renderer/components/CopyWithFeedback";
import FormattedVal from "~/renderer/components/FormattedVal";
import { SplitAddress } from "~/renderer/components/OperationsList/AddressCellShared";
import Text from "~/renderer/components/Text";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
import MissingNeuron from "./MissingNeuron";
import { NeuronDetailRow, NeuronSection } from "../../components/NeuronDetails";
import { toBigNumber } from "../../amounts";
import { useFormatDuration } from "../../useFormatDuration";
import { useGovernanceTopicLabel } from "../../useGovernanceTopicLabel";
import { useNeuronActions } from "../../neuronFlow/useNeuronActions";
import type { StepProps } from "../../neuronFlow/types";

/**
 * Percentage above the 1x base, as the bonus is presented to the user.
 *
 * The dissolve-delay curve is quadratic, so it is nearly flat near zero: rounding to a whole percent
 * reported +0% for every delay under 36.5 days — the voting minimum being 14 days, that covered the
 * whole band a freshly locked neuron sits in — while the voting power beside it visibly disagreed.
 * It also lost exact values further up, rendering the +12.5% of a six-month delay as +13%.
 *
 * Two decimals is as far as the figure means anything: it is a ratio derived from the dissolve
 * delay, not a unit-exact amount like the e8s voting power above it.
 * Trailing zeros are dropped so the round values still read as +50% and +200%.
 */
const bonusPercent = (multiplier: number) => String(Number(((multiplier - 1) * 100).toFixed(2)));

// Following and periodic confirmation are voting actions, which the canister authorizes for hot keys
// as well as the controller (governance.rs: `follow` and `refresh_voting_power` both gate on
// `is_authorized_to_vote`). Gating these on the controller would lock a hot-key holder out of the
// only two things a hot key is for.
const votingActions = (action: () => void, label: string) => [{ label, onClick: action }];

const StepManage = ({
  account,
  neurons,
  selectedNeuronId,
  onChangeTransaction,
  transitionTo,
  setLastAction,
  resetAttempt,
  setSelectedNeuronId,
}: StepProps) => {
  const { t } = useTranslation();
  const formatDuration = useFormatDuration();
  const topicLabel = useGovernanceTopicLabel();
  const principal = useICPPrincipal(account);
  const unit = useAccountUnit(account);

  const neuron = neurons.find(n => n.id?.toString() === selectedNeuronId);
  const actions = useNeuronActions({
    account,
    // A neuron can disappear between steps if a refresh lands while this step is open, so the hook
    // takes it as optional and the guard below keeps a missing one off the screen.
    neuron,
    onChangeTransaction,
    transitionTo,
    setLastAction,
    resetAttempt,
  });
  const canTopUp = useCanTopUpNeuron(account, neuron);
  const transferFee = getIcpTransferFee(account.currency);
  const minNeuronStake = getIcpMinNeuronStake(account.currency);

  // Disburse and a refresh both drop a neuron from the snapshot while this step may still name it.
  if (!neuron) {
    return <MissingNeuron setSelectedNeuronId={setSelectedNeuronId} transitionTo={transitionTo} />;
  }

  const neuronId = neuron.id?.toString() ?? "";
  const permissions = getNeuronActionPermissions(neuron);
  const isControlled = isDeviceControlledNeuron(neuron, principal);
  const votingPower = neuronDecidingVotingPower(neuron);
  const dissolveDelay = getNeuronDissolveDurationSeconds(neuron);
  // The dissolve-delay step enters whole days, the unit the NNS bounds are quoted in, so headroom of
  // less than a day is no headroom: the entry floors to zero and cannot be submitted. Comparing
  // seconds instead let a neuron at 730 days — twelve hours short of the two-year maximum — open a
  // screen with nothing enterable on it.
  // Withheld while spawning: legal, but the mint still lands at spawn time and the minted ICP then
  // dissolves for that much longer, so there is nothing to gain from it yet.
  const canExtendDissolveDelay =
    neuronState(neuron) !== NeuronState.Spawning &&
    BigInt(NNS_MAXIMUM_DISSOLVE_DELAY) - dissolveDelay >= BigInt(SECONDS_IN_DAY);
  const secondsTillExpiry = neuronCanVote(neuron)
    ? getSecondsTillVotingPowerExpires(neuron)
    : undefined;
  const maturity = neuron.maturityE8sEquivalent + neuron.stakedMaturityE8sEquivalent;
  const followedTopics = neuron.followees.length;

  // Anything that moves the stake needs the controller.
  const controlledActions = (available: boolean, action: () => void, label: string) =>
    isControlled && available ? [{ label, onClick: action }] : [];

  // Full power for six months, then a month of linear decay, then power and following are both gone.
  // getSecondsTillVotingPowerExpires counts to that last moment, so a remainder inside the
  // clear-following window means decay has already begun.
  const votingPowerCountdown = (remaining: number) => {
    if (remaining <= 0) {
      return t("internetComputer.manageNeuronFlow.manage.votingPower.expired");
    }
    if (remaining <= NNS_CLEAR_FOLLOWING_AFTER_SECONDS) {
      return t("internetComputer.manageNeuronFlow.manage.votingPower.decaying", {
        duration: formatDuration(remaining),
      });
    }
    return t("internetComputer.manageNeuronFlow.manage.votingPower.decayStartsIn", {
      duration: formatDuration(remaining - NNS_CLEAR_FOLLOWING_AFTER_SECONDS),
    });
  };

  return (
    <Box flow={2} px={4}>
      <TrackScreen
        category="Manage Neurons ICP Flow"
        name="Step Manage"
        flow="stake"
        action="manageNeuron"
        currency={account.currency.id}
      />

      <NeuronSection
        title={
          <Box horizontal alignItems="center" style={{ gap: 8 }}>
            {t("internetComputer.manageNeuronFlow.manage.neuron")}
            {/* The id is copied to be pasted into Follow, and shortened from the middle: the tail
                is what distinguishes two ids sharing a prefix. */}
            <SplitAddress value={neuronId} />
            {neuronId ? <CopyWithFeedback text={neuronId} /> : null}
          </Box>
        }
        value={
          <FormattedVal
            val={toBigNumber(neuronStake(neuron))}
            unit={unit}
            showCode
            disableRounding
          />
        }
      >
        {isControlled ? null : (
          <Text ff="Inter|Regular" fontSize={3} color="neutral.c70">
            <Trans i18nKey="internetComputer.manageNeuronFlow.manage.hotKeyOnly" />
          </Text>
        )}
      </NeuronSection>

      <NeuronSection
        title={t("internetComputer.manageNeuronFlow.manage.votingPower.title")}
        tooltip={t("internetComputer.manageNeuronFlow.manage.votingPower.tooltip")}
        value={
          votingPower > 0n ? (
            <FormattedVal val={toBigNumber(votingPower)} unit={unit} disableRounding />
          ) : (
            <Trans i18nKey="internetComputer.common.none" />
          )
        }
      >
        {/* This row and the next are the base the bonuses below multiply. The row used to show the
            cached stake, which is neither the neuron's own figure above (fees are deducted from it)
            nor the base voting power is computed from (staked maturity is added to it). */}
        <NeuronDetailRow
          label={t("internetComputer.manageNeuronFlow.manage.votingPower.staked")}
          value={
            <FormattedVal
              val={toBigNumber(neuronStake(neuron))}
              unit={unit}
              showCode
              disableRounding
            />
          }
          actions={
            // A top-up is a ledger transfer with no minimum, so the only bound is covering the fee.
            // Without spendable ICP every amount comes back as NotEnoughBalance, which makes the
            // whole flow a dead end rather than a correctable mistake. The same is true without a
            // recoverable stake nonce, which the transfer has to reuse and only this account's own
            // history holds.
            isControlled && canTopUp && account.spendableBalance.gt(transferFee.toString())
              ? [
                  {
                    label: t("internetComputer.manageNeuronFlow.manage.votingPower.increaseStake"),
                    onClick: actions.onClickIncreaseStake,
                    testId: "icp-increase-stake-button",
                  },
                ]
              : []
          }
        />
        <NeuronDetailRow
          label={t("internetComputer.manageNeuronFlow.manage.maturity.staked")}
          tooltip={t("internetComputer.manageNeuronFlow.manage.maturity.stakedTooltip")}
          value={
            <FormattedVal
              val={toBigNumber(neuron.stakedMaturityE8sEquivalent)}
              unit={unit}
              showCode
              disableRounding
            />
          }
        />
        {/* State owns the lifecycle actions. It used to share a row with the age bonus, which read
            as though "Locked" were the bonus's value. */}
        <NeuronDetailRow
          label={t("internetComputer.manageNeuronFlow.manage.votingPower.state")}
          value={t(`internetComputer.neuronState.${getNeuronState(neuron)}`)}
          actions={[
            ...controlledActions(
              // Dissolved, and a stake the ledger fee leaves something of: disburse moves the stake
              // less the fee with the fee on top, so at or under it the ledger refuses the transfer.
              neuronCanDisburse(neuron, transferFee),
              actions.onClickDisburse,
              t("internetComputer.common.disburse"),
            ),
            ...controlledActions(
              permissions.canStartDissolving,
              actions.onClickStartStopDissolving,
              t("internetComputer.common.startDissolving"),
            ),
            ...controlledActions(
              permissions.canStopDissolving,
              actions.onClickStartStopDissolving,
              t("internetComputer.common.stopDissolving"),
            ),
          ]}
        />
        <NeuronDetailRow
          label={t("internetComputer.manageNeuronFlow.manage.votingPower.ageBonus")}
          tooltip={t("internetComputer.manageNeuronFlow.manage.votingPower.ageBonusTooltip")}
          value={t("internetComputer.manageNeuronFlow.manage.votingPower.bonusValue", {
            percent: bonusPercent(ageMultiplier(neuron.ageSeconds)),
          })}
        />
        <NeuronDetailRow
          label={t("internetComputer.manageNeuronFlow.manage.votingPower.dissolveDelayBonus", {
            // Live, like the figure it explains: a dissolving neuron's bonus follows its countdown.
            percent: bonusPercent(dissolveDelayMultiplier(dissolveDelay)),
          })}
          tooltip={t(
            "internetComputer.manageNeuronFlow.manage.votingPower.dissolveDelayBonusTooltip",
          )}
          value={
            dissolveDelay > 0n
              ? formatDuration(dissolveDelay)
              : t("internetComputer.manageNeuronFlow.manage.votingPower.noDissolveDelay")
          }
          actions={controlledActions(
            canExtendDissolveDelay,
            actions.onClickSetDissolveDelay,
            // Must agree with the transaction type useNeuronActions picks: only a dissolved neuron
            // sets its delay outright, every other state can only add to it.
            t(
              isNeuronDissolved(neuron)
                ? "internetComputer.manageNeuronFlow.manage.votingPower.setDissolveDelay"
                : "internetComputer.manageNeuronFlow.manage.votingPower.increaseDissolveDelay",
            ),
          )}
        />
        {secondsTillExpiry === undefined ? null : (
          <NeuronDetailRow
            label={votingPowerCountdown(secondsTillExpiry)}
            tooltip={t(
              "internetComputer.manageNeuronFlow.manage.votingPower.confirmFollowingTooltip",
            )}
            actions={votingActions(
              actions.onClickConfirmFollowing,
              t("internetComputer.manageNeuronFlow.manage.votingPower.confirmFollowing"),
            )}
          />
        )}
      </NeuronSection>

      <NeuronSection
        title={t("internetComputer.manageNeuronFlow.manage.maturity.title")}
        tooltip={t("internetComputer.manageNeuronFlow.manage.maturity.tooltip")}
        value={<FormattedVal val={toBigNumber(maturity)} unit={unit} disableRounding />}
      >
        <NeuronDetailRow
          label={t("internetComputer.manageNeuronFlow.manage.maturity.available")}
          value={
            <FormattedVal
              val={toBigNumber(neuron.maturityE8sEquivalent)}
              unit={unit}
              disableRounding
            />
          }
          actions={[
            ...controlledActions(
              neuronCanStakeMaturity(neuron),
              actions.onClickStakeMaturity,
              t("internetComputer.manageNeuronFlow.manage.maturity.stake"),
            ),
            ...controlledActions(
              // Spawning the whole balance is the best case; below that nothing can be spawned.
              neuronCanSpawn(neuron, minNeuronStake),
              actions.onClickSpawnNeuron,
              t("internetComputer.manageNeuronFlow.manage.maturity.spawn"),
            ),
          ]}
        />
        {/* Rendered even at zero: the section total is the two maturities added together, so hiding
            a component leaves a heading nobody can reconcile against its rows. */}
        <NeuronDetailRow
          label={t("internetComputer.manageNeuronFlow.manage.maturity.staked")}
          tooltip={t("internetComputer.manageNeuronFlow.manage.maturity.stakedTooltip")}
          value={
            <FormattedVal
              val={toBigNumber(neuron.stakedMaturityE8sEquivalent)}
              unit={unit}
              disableRounding
            />
          }
        />
        <NeuronDetailRow
          label={t("internetComputer.manageNeuronFlow.manage.maturity.autoStake")}
          tooltip={t("internetComputer.manageNeuronFlow.manage.maturity.autoStakeTooltip")}
          value={t(
            neuron.autoStakeMaturity
              ? "internetComputer.common.enabled"
              : "internetComputer.common.disabled",
          )}
          actions={controlledActions(
            true,
            () => actions.onClickAutoStakeMaturity(!neuron.autoStakeMaturity),
            t(
              neuron.autoStakeMaturity
                ? "internetComputer.common.disable"
                : "internetComputer.common.enable",
            ),
          )}
        />
      </NeuronSection>

      <NeuronSection
        title={t("internetComputer.manageNeuronFlow.manage.following.title")}
        tooltip={t("internetComputer.manageNeuronFlow.manage.following.tooltip")}
        value={t("internetComputer.manageNeuronFlow.manage.following.count", {
          count: followedTopics,
        })}
      >
        {neuron.followees.map(followee => (
          <NeuronDetailRow
            key={followee.topic}
            label={topicLabel(followee.topic)}
            value={followee.followeeIds.map(id => id.toString()).join(", ")}
          />
        ))}
        <NeuronDetailRow
          label={t("internetComputer.manageNeuronFlow.manage.following.edit")}
          actions={votingActions(
            actions.onClickFollow,
            t("internetComputer.manageNeuronFlow.manage.following.follow"),
          )}
        />
      </NeuronSection>

      <NeuronSection
        title={t("internetComputer.manageNeuronFlow.manage.hotKeys.title")}
        tooltip={t("internetComputer.manageNeuronFlow.manage.hotKeys.tooltip")}
      >
        {neuron.hotKeys.map(hotKey => (
          <NeuronDetailRow
            key={hotKey}
            label={hotKey}
            actions={controlledActions(
              true,
              () => actions.onClickRemoveHotKey(hotKey),
              t("internetComputer.manageNeuronFlow.manage.hotKeys.remove"),
            )}
          />
        ))}
        <NeuronDetailRow
          label={t("internetComputer.manageNeuronFlow.manage.hotKeys.add")}
          actions={controlledActions(
            neuronCanAddHotKey(neuron),
            actions.onClickAddHotKey,
            t("internetComputer.manageNeuronFlow.manage.hotKeys.addAction"),
          )}
        />
      </NeuronSection>

      <NeuronSection title={t("internetComputer.manageNeuronFlow.manage.advanced.title")}>
        <NeuronDetailRow
          label={t("internetComputer.manageNeuronFlow.manage.advanced.split")}
          tooltip={t("internetComputer.manageNeuronFlow.manage.advanced.splitTooltip")}
          actions={controlledActions(
            neuronCanBeSplit(neuron, transferFee, minNeuronStake),
            actions.onClickSplitNeuron,
            t("internetComputer.manageNeuronFlow.manage.advanced.splitAction"),
          )}
        />
      </NeuronSection>
    </Box>
  );
};

export default StepManage;
