import React, { Suspense, lazy } from "react";
import ModularDialogRoot from "LLD/features/ModularDialog/ModularDialogRoot";
import SendFlowRoot from "LLD/features/Send/SendFlowRoot";
import ActionConfirmationDialog from "LLD/features/ActionConfirmationDialog";
import ActionMenuDialog from "LLD/features/ActionMenuDialog";

const PerpsSignRoot = lazy(() => import("LLD/features/Perps/screens/PerpsSign/PerpsSignDialog"));
const PerpsDepositRoot = lazy(
  () => import("LLD/features/Perps/screens/PerpsDeposit/PerpsDepositDialog"),
);
const PerpsWithdrawRoot = lazy(
  () => import("LLD/features/Perps/screens/PerpsWithdraw/PerpsWithdrawDialog"),
);
const PerpsWithdrawSummaryRoot = lazy(
  () => import("LLD/features/Perps/screens/PerpsWithdrawSummary/PerpsWithdrawSummaryDialog"),
);
const PerpsWithdrawSignRoot = lazy(
  () => import("LLD/features/Perps/screens/PerpsWithdrawSign/PerpsWithdrawSignDialog"),
);
const PerpsReviewRoot = lazy(
  () => import("LLD/features/Perps/screens/PerpsReview/PerpsReviewDialog"),
);
const PerpsDepositSignRoot = lazy(
  () => import("LLD/features/Perps/screens/PerpsDepositSign/PerpsDepositSignDialog"),
);
const PerpsTransactionSignedRoot = lazy(
  () => import("LLD/features/Perps/screens/PerpsTransactionSigned/PerpsTransactionSignedDialog"),
);
const PredictionsSigningRoot = lazy(
  () => import("LLD/features/Predictions/signingIntent/PredictionsSigningRoot"),
);
const PredictionsDialogRoot = lazy(() =>
  import("@features/flow-predictions").then(module => ({ default: module.PredictionsSheet })),
);
const PredictionsSetupRoot = lazy(() =>
  import("@features/flow-predictions").then(module => ({ default: module.PredictionsSetupSheet })),
);
const PredictionsOrderRoot = lazy(() =>
  import("@features/flow-predictions").then(module => ({ default: module.PredictionsOrderSheet })),
);
const StakePositionDialogRoot = lazy(
  () => import("LLD/features/StakePosition/StakePositionDialogRoot"),
);
const ReleaseNotes = lazy(() => import("LLD/features/ReleaseNotes"));
const BuyDevice = lazy(() => import("LLD/features/BuyDevice"));
const FinishOnboardingDialog = lazy(
  () => import("LLD/features/FinishOnboarding/FinishOnboardingDialog"),
);
const PtxInfoDialog = lazy(() => import("LLD/features/PtxInfoDialog"));
const LiveAppModal = lazy(() => import("LLD/features/LiveAppModal"));
const GenericAwarenessModal = lazy(() => import("LLD/features/GenericAwarenessModal"));
const SwapTransactionStatusDialog = lazy(() => import("LLD/features/SwapTransactionStatusDialog"));
const CurrencyRegionRestrictedDialog = lazy(
  () => import("LLD/features/CurrencyRegionRestrictedDialog"),
);
const FamilyDialogs = lazy(() => import("LLD/features/FamilyDialogs"));
const AccountPublicKeyUnavailableDialog = lazy(
  () => import("LLD/features/AccountPublicKeyUnavailableDialog"),
);
const ReceiveAddressDialog = lazy(() => import("LLD/features/Receive/screens/ReceiveAddress"));
const App18IdentityStepHost = lazy(() =>
  import("LLD/features/AgentIntent/identity/App18IdentityStepHost").then(module => ({
    default: module.App18IdentityStepHost,
  })),
);

/** Mounts all root-level dialogs and flows. Add new global dialogs here. */
const GlobalDialogs = () => (
  <>
    <ModularDialogRoot />
    <Suspense fallback={null}>
      <App18IdentityStepHost />
    </Suspense>
    <Suspense fallback={null}>
      <SendFlowRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PerpsSignRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PerpsDepositRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PerpsWithdrawRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PerpsWithdrawSummaryRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PerpsWithdrawSignRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PerpsReviewRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PerpsDepositSignRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PerpsTransactionSignedRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PredictionsDialogRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PredictionsSigningRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PredictionsSetupRoot />
    </Suspense>
    <Suspense fallback={null}>
      <PredictionsOrderRoot />
    </Suspense>
    <Suspense fallback={null}>
      <StakePositionDialogRoot />
    </Suspense>
    <ActionConfirmationDialog />
    <ActionMenuDialog />
    <Suspense fallback={null}>
      <ReleaseNotes />
    </Suspense>
    <Suspense fallback={null}>
      <BuyDevice />
    </Suspense>
    <Suspense fallback={null}>
      <FinishOnboardingDialog />
    </Suspense>
    <Suspense fallback={null}>
      <PtxInfoDialog />
    </Suspense>
    <Suspense fallback={null}>
      <LiveAppModal />
    </Suspense>
    <Suspense fallback={null}>
      <GenericAwarenessModal />
    </Suspense>
    <Suspense fallback={null}>
      <SwapTransactionStatusDialog />
    </Suspense>
    <Suspense fallback={null}>
      <AccountPublicKeyUnavailableDialog />
    </Suspense>
    <Suspense fallback={null}>
      <ReceiveAddressDialog />
    </Suspense>
    <Suspense fallback={null}>
      <CurrencyRegionRestrictedDialog />
    </Suspense>
    <Suspense fallback={null}>
      <FamilyDialogs />
    </Suspense>
  </>
);

export default GlobalDialogs;
