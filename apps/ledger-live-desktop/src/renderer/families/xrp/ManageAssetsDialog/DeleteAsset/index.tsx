import React from "react";
import { useTranslation } from "react-i18next";
import type { XrpTokenAccount } from "@ledgerhq/live-common/families/xrp/types";
import type { Account } from "@ledgerhq/types-live";
import { TrackScreen } from "@shared/analytics-react";
import { InfoState } from "@shared/ui-info-state";
import TranslatedError from "~/renderer/components/TranslatedError";
import { SignatureSteps } from "../../components/Signature";
import { StepScreen } from "../../components/StepScreen";
import { useDeleteAssetViewModel } from "./useDeleteAssetViewModel";

const DELETE_TRACK_NAMES = { success: "DeleteSuccess", error: "DeleteError" };

type Props = Readonly<{
  account: Account;
  tokenAccount: XrpTokenAccount;
  onBack: () => void;
  onClose: () => void;
}>;

export function DeleteAsset({ account, tokenAccount, onBack, onClose }: Props) {
  const { t } = useTranslation();
  const { ticker } = tokenAccount.token;

  if (tokenAccount.balance.gt(0)) {
    return (
      <StepScreen onClose={onClose}>
        <TrackScreen category="XrpManageTokenFlow" name="DeleteBlocked" />
        <InfoState
          preset="error"
          size="hug"
          testID="xrp-delete-asset-blocked"
          title={t("xrp.manageAssets.deleteBlocked.title", { ticker })}
          description={t("xrp.manageAssets.deleteBlocked.description", { ticker })}
          primaryCta={{ label: t("xrp.manageAssets.editAsset.gotIt"), onPress: onBack }}
        />
      </StepScreen>
    );
  }

  return (
    <DeleteEmptyAsset
      account={account}
      tokenAccount={tokenAccount}
      onBack={onBack}
      onClose={onClose}
    />
  );
}

function DeleteEmptyAsset({ account, tokenAccount, onBack, onClose }: Props) {
  const { t } = useTranslation();
  const viewModel = useDeleteAssetViewModel(account, tokenAccount, onClose);
  const { signature, error } = viewModel;
  const { ticker } = tokenAccount.token;

  if (signature.phase !== "idle") {
    return (
      <SignatureSteps
        signature={signature}
        successTitle={t("xrp.manageAssets.deleteSuccess.title", { ticker })}
        successDescription={t("xrp.manageAssets.deleteSuccess.description")}
        hideViewDetails
        errorTitle={t("xrp.manageAssets.deleteError.title")}
        trackCategory="XrpManageTokenFlow"
        trackNames={DELETE_TRACK_NAMES}
        onClose={onClose}
      />
    );
  }

  if (viewModel.isFeeErrorShown) {
    return (
      <StepScreen onBack={onBack} onClose={onClose}>
        <TrackScreen category="XrpManageTokenFlow" name="DeleteFeeError" />
        <InfoState
          preset="error"
          size="hug"
          testID="xrp-delete-asset-fee-error"
          title={t("xrp.manageAssets.deleteFeeError.title")}
          description={t("xrp.manageAssets.deleteFeeError.description", {
            minimumAmount: viewModel.feeMinimum,
          })}
          primaryCta={{
            label: t("xrp.manageAssets.deleteFeeError.swap"),
            onPress: viewModel.onSwap,
            testID: "xrp-delete-asset-swap",
          }}
        />
      </StepScreen>
    );
  }

  return (
    <StepScreen onBack={onBack} onClose={onClose}>
      <TrackScreen category="XrpManageTokenFlow" name="DeleteConfirm" />
      <InfoState
        preset="info"
        size="hug"
        testID="xrp-delete-asset-confirm"
        title={t("xrp.manageAssets.deleteConfirm.title", { ticker })}
        description={
          viewModel.unlockedAmount
            ? t("xrp.manageAssets.deleteConfirm.description", {
                amount: viewModel.unlockedAmount,
              })
            : t("xrp.manageAssets.deleteConfirm.descriptionWithoutAmount")
        }
        banner={
          error
            ? {
                appearance: "error",
                testID: "xrp-delete-asset-error",
                description: (
                  <>
                    <span className="block">
                      <TranslatedError error={error} field="title" />
                    </span>
                    <TranslatedError error={error} field="description" />
                  </>
                ),
              }
            : undefined
        }
        primaryCta={{
          label: t("common.continue"),
          onPress: viewModel.onContinue,
          disabled: viewModel.isContinueDisabled,
          loading: viewModel.bridgePending,
          testID: "xrp-delete-asset-continue",
        }}
      />
    </StepScreen>
  );
}
