import React from "react";
import { useTranslation } from "react-i18next";
import { Banner, Button } from "@ledgerhq/lumen-ui-react";
import type { XrpTokenAccount } from "@ledgerhq/live-common/families/xrp/types";
import type { Account } from "@ledgerhq/types-live";
import { TrackScreen } from "@shared/analytics-react";
import TranslatedError from "~/renderer/components/TranslatedError";
import { SignatureSteps } from "../../components/Signature";
import { StepScreen } from "../../components/StepScreen";
import { BalanceLimitScreen } from "../../components/TrustSettings/BalanceLimitScreen";
import { TrustSettingsRows } from "../../components/TrustSettings/TrustSettingsRows";
import { useEditAssetViewModel } from "./useEditAssetViewModel";

const EDIT_TRACK_NAMES = { success: "EditSuccess", error: "EditError" };

type Props = Readonly<{
  account: Account;
  tokenAccount: XrpTokenAccount;
  onBack: () => void;
  onClose: () => void;
}>;

export function EditAsset({ account, tokenAccount, onBack, onClose }: Props) {
  const { t } = useTranslation();
  const viewModel = useEditAssetViewModel(account, tokenAccount);
  const { signature, trustSettings, error } = viewModel;

  if (signature.phase !== "idle") {
    return (
      <SignatureSteps
        signature={signature}
        successTitle={t("xrp.manageAssets.editAsset.success")}
        successDescription={t("xrp.manageAssets.editAsset.successDescription")}
        hideViewDetails
        errorTitle={t("xrp.manageAssets.editAsset.errorTitle")}
        trackCategory="XrpManageTokenFlow"
        trackNames={EDIT_TRACK_NAMES}
        onClose={onClose}
      />
    );
  }

  if (trustSettings.isLimitStep) {
    return (
      <>
        <TrackScreen category="XrpManageTokenFlow" name="BalanceLimit" />
        <BalanceLimitScreen settings={trustSettings} onClose={onClose} />
      </>
    );
  }

  return (
    <StepScreen title={t("xrp.manageAssets.editAsset.title")} onBack={onBack} onClose={onClose}>
      <TrackScreen category="XrpManageTokenFlow" name="TokenSettings" />
      <TrustSettingsRows settings={trustSettings} />
      {viewModel.isCurrentLimitZero ? (
        <Banner appearance="warning" description={t("xrp.tokenSettings.currentLimitZero")} />
      ) : null}
      {error ? (
        <Banner
          appearance="error"
          description={
            <>
              <span className="block">
                <TranslatedError error={error} field="title" />
              </span>
              <TranslatedError error={error} field="description" />
            </>
          }
          data-testid="xrp-edit-asset-error"
        />
      ) : null}
      <Button
        appearance="base"
        size="lg"
        isFull
        loading={viewModel.bridgePending}
        disabled={viewModel.isContinueDisabled}
        onClick={signature.onStart}
        data-testid="xrp-edit-asset-continue"
      >
        {t("common.continue")}
      </Button>
    </StepScreen>
  );
}
