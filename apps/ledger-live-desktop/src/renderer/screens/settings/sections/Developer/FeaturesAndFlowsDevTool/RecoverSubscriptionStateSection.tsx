import React from "react";
import { useTranslation } from "react-i18next";
import { Button, Divider } from "@ledgerhq/lumen-ui-react";
import { Flex } from "@ledgerhq/react-ui";
import { useRecoverSubscriptionState } from "LLD/features/Settings/sections/postOnboardingTool/useRecoverSubscriptionState";
import { LedgerRecoverSubscriptionStateEnum } from "~/types/recoverSubscriptionState";

const OPTIONS = [
  {
    value: LedgerRecoverSubscriptionStateEnum.NO_SUBSCRIPTION,
    labelKey: "settings.developer.featuresAndFlowsDevTool.recover.noSubscription",
  },
  {
    value: LedgerRecoverSubscriptionStateEnum.BACKUP_VERIFY_IDENTITY,
    labelKey: "settings.developer.featuresAndFlowsDevTool.recover.inProgress",
  },
  {
    value: LedgerRecoverSubscriptionStateEnum.BACKUP_DONE,
    labelKey: "settings.developer.featuresAndFlowsDevTool.recover.backupDone",
  },
] as const;

export const RecoverSubscriptionStateSection = () => {
  const { t } = useTranslation();
  const { subscriptionState, setSubscriptionState } = useRecoverSubscriptionState();

  return (
    <div className="flex flex-col gap-4">
      <span className="body-2-semi-bold text-muted">
        {t("settings.developer.featuresAndFlowsDevTool.recover.title")}
      </span>
      <Divider />
      <span className="body-3 text-muted">
        {t("settings.developer.featuresAndFlowsDevTool.recover.description")}
      </span>
      <Flex flexDirection="row" columnGap={3} mt={2}>
        {OPTIONS.map(({ value, labelKey }) => (
          <Button
            key={value}
            size="sm"
            appearance={subscriptionState === value ? "accent" : "transparent"}
            onClick={() => setSubscriptionState(value)}
          >
            {t(labelKey)}
          </Button>
        ))}
      </Flex>
    </div>
  );
};
