import React from "react";
import {
  AmountDisplay,
  Banner,
  Button,
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  DescriptionItemValue,
  MediaImage,
  DialogBody,
  DialogFooter,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { PositionRow } from "../PositionRows";
import type { StakePositionAmount } from "../../types";
import type { StakePositionDetailsViewProps } from "./StakePositionDetailsView.types";

function RewardsHeadline({
  title,
  rewards,
}: Readonly<{ title: string; rewards: NonNullable<StakePositionDetailsViewProps["rewards"]> }>) {
  const { amount, headline } = rewards;
  return (
    <div className="flex flex-col" data-testid="stake-position-rewards">
      <span className="body-3 text-muted">{title}</span>
      {headline ? (
        <AmountDisplay
          className="mt-12"
          size="sm"
          value={headline.value}
          formatter={headline.formatter}
          hidden={headline.hidden}
          animate={false}
        />
      ) : null}
      <span className={headline ? "mt-4 body-3 text-muted" : "mt-12 heading-1-semi-bold text-base"}>
        {amount.crypto}
      </span>
    </div>
  );
}

function InitialDeposit({ amount }: Readonly<{ amount: StakePositionAmount }>) {
  if (!amount.fiat) return <DescriptionItemValue>{amount.crypto}</DescriptionItemValue>;
  return (
    <div className="flex items-center gap-8">
      <span className="body-2 text-muted">{amount.crypto}</span>
      <DescriptionItemValue>{amount.fiat}</DescriptionItemValue>
    </div>
  );
}

export function StakePositionDetailsView({
  labels,
  rewards,
  balance,
  initialDeposit,
  apyBadge,
  apyAppearance,
  status,
  account,
  validator,
  exitAction,
  notice,
  showEarnMore,
  onEarnMore,
  onReactivate,
  onSelectExitAction,
  testID,
}: StakePositionDetailsViewProps) {
  return (
    <>
      <DialogBody data-testid={testID}>
        <div className="flex flex-col gap-24">
          {rewards ? <RewardsHeadline title={labels.totalRewards} rewards={rewards} /> : null}
          {balance || exitAction ? (
            <Card type="info">
              <CardHeader>
                <CardLeading>
                  {balance ? (
                    <CardContent>
                      <CardContentTitle>{balance.crypto}</CardContentTitle>
                      <CardContentDescription>{labels.currentBalance}</CardContentDescription>
                    </CardContent>
                  ) : null}
                </CardLeading>
                {exitAction ? (
                  <CardTrailing>
                    <Button
                      appearance="gray"
                      size="sm"
                      loading={exitAction.isPending}
                      disabled={exitAction.isDisabled}
                      onClick={onSelectExitAction}
                    >
                      {exitAction.label}
                    </Button>
                  </CardTrailing>
                ) : null}
              </CardHeader>
            </Card>
          ) : null}
          {notice ? <Banner appearance={notice.appearance} description={notice.text} /> : null}
          <div className="flex flex-col gap-12">
            <h3 className="heading-5-semi-bold text-base">{labels.sectionTitle}</h3>
            <div className="flex flex-col gap-16">
              {initialDeposit ? (
                <PositionRow label={initialDeposit.label}>
                  <InitialDeposit amount={initialDeposit.amount} />
                </PositionRow>
              ) : null}
              {apyBadge ? (
                <PositionRow label={labels.apy}>
                  <Tag size="sm" appearance={apyAppearance} label={apyBadge} />
                </PositionRow>
              ) : null}
              <PositionRow label={labels.status}>
                <DescriptionItemValue>{status}</DescriptionItemValue>
              </PositionRow>
              {account ? (
                <PositionRow label={labels.account}>
                  <div className="flex items-center gap-8">
                    <DescriptionItemValue>{account.name}</DescriptionItemValue>
                    {account.icon}
                  </div>
                </PositionRow>
              ) : null}
              {validator ? (
                <PositionRow label={labels.validator}>
                  <div className="flex items-center gap-8">
                    <DescriptionItemValue>{validator.name}</DescriptionItemValue>
                    <MediaImage
                      size={20}
                      shape="circle"
                      src={validator.imageUrl}
                      alt=""
                      fallback={validator.initial}
                      data-testid="stake-position-validator-image"
                    />
                  </div>
                </PositionRow>
              ) : null}
            </div>
          </div>
        </div>
      </DialogBody>
      {showEarnMore ? (
        <DialogFooter>
          <Button appearance="base" size="lg" isFull onClick={onEarnMore}>
            {labels.earnMore}
          </Button>
        </DialogFooter>
      ) : null}
      {onReactivate ? (
        <DialogFooter>
          <Button appearance="base" size="lg" isFull onClick={onReactivate}>
            {labels.reactivate}
          </Button>
        </DialogFooter>
      ) : null}
    </>
  );
}
