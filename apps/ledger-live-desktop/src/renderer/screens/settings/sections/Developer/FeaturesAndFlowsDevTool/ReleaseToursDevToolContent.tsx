import React from "react";
import { useSelector, useDispatch } from "LLD/hooks/redux";
import { productTourCompletedSelector } from "~/renderer/reducers/settings";
import { setProductTourCompleted } from "~/renderer/actions/settings";
import { ProductTourSection } from "./ProductTourSection";
import { Q2TourSection } from "./Q2TourSection";
import { Q3TourSection } from "./Q3TourSection";
import { useReleaseToursDevToolViewModel } from "./useReleaseToursDevToolViewModel";
import { useProductTourDialogViewModel, ProductTourDialog } from "LLD/features/ProductTour/Drawer";
import { Q2TourDialog, useQ2TourDrawerViewModel } from "LLD/features/Q2Tour";
import { Q3TourDialog, useQ3TourDrawerViewModel } from "LLD/features/Q3Tour";

type ReleaseToursDevToolContentProps = Readonly<{
  expanded: boolean;
  children?: React.ReactNode;
}>;

export const ReleaseToursDevToolContent = ({
  expanded,
  children,
}: ReleaseToursDevToolContentProps) => {
  const dispatch = useDispatch();
  const productTourCompleted = useSelector(productTourCompletedSelector);
  const {
    hasSeenQ2Tour,
    isQ2TourEnabled,
    hasSeenQ3Tour,
    isQ3TourEnabled,
    selectedQ3TourVariant,
    handleToggleQ2TourHasSeen,
    handleToggleQ2TourEnabled,
    handleToggleQ3TourHasSeen,
    handleToggleQ3TourEnabled,
    handleQ3TourVariantChange,
  } = useReleaseToursDevToolViewModel();

  const {
    isOpen,
    openDialog: openProductTourDialog,
    onClose,
    onDismiss,
    onComplete,
    onPrimaryAction,
    onSlideChange,
  } = useProductTourDialogViewModel();
  const {
    isDialogOpen: isQ2TourOpen,
    handleOpenDialog: handleOpenQ2Tour,
    closeDrawer: closeQ2Tour,
    dismissDrawer: dismissQ2Tour,
    completeDrawer: completeQ2Tour,
    onSlideChange: onQ2TourSlideChange,
    onContinueClick: onQ2TourContinueClick,
  } = useQ2TourDrawerViewModel();
  const {
    tour: q3Tour,
    isDialogOpen: isQ3TourOpen,
    handleOpenDialog: handleOpenQ3Tour,
    closeDrawer: closeQ3Tour,
    dismissDrawer: dismissQ3Tour,
    completeDrawer: completeQ3Tour,
    onSlideChange: onQ3TourSlideChange,
    onContinueClick: onQ3TourContinueClick,
  } = useQ3TourDrawerViewModel();

  const handleToggleProductTourCompleted = () => {
    dispatch(setProductTourCompleted(!productTourCompleted));
  };

  return (
    <>
      {expanded ? (
        <div className="mt-4 flex flex-col gap-12">
          <ProductTourSection
            productTourCompleted={productTourCompleted}
            onToggleProductTourCompleted={handleToggleProductTourCompleted}
            onOpenProductTour={openProductTourDialog}
          />
          <Q2TourSection
            hasSeen={hasSeenQ2Tour}
            isEnabled={isQ2TourEnabled}
            onToggleHasSeen={handleToggleQ2TourHasSeen}
            onToggleEnabled={handleToggleQ2TourEnabled}
            onOpenDrawer={handleOpenQ2Tour}
          />
          <Q3TourSection
            hasSeen={hasSeenQ3Tour}
            isEnabled={isQ3TourEnabled}
            selectedVariant={selectedQ3TourVariant}
            onToggleHasSeen={handleToggleQ3TourHasSeen}
            onToggleEnabled={handleToggleQ3TourEnabled}
            onVariantChange={handleQ3TourVariantChange}
            onOpenDrawer={handleOpenQ3Tour}
          />
          {children}
        </div>
      ) : null}
      <ProductTourDialog
        isOpen={isOpen}
        onClose={onClose}
        onDismiss={onDismiss}
        onComplete={onComplete}
        onPrimaryAction={onPrimaryAction}
        onSlideChange={onSlideChange}
      />
      <Q2TourDialog
        isOpen={isQ2TourOpen}
        onHeaderClose={closeQ2Tour}
        onDismiss={dismissQ2Tour}
        onContinueClick={onQ2TourContinueClick}
        onComplete={completeQ2Tour}
        onSlideChange={onQ2TourSlideChange}
      />
      <Q3TourDialog
        tour={q3Tour}
        isOpen={isQ3TourOpen}
        onHeaderClose={closeQ3Tour}
        onDismiss={dismissQ3Tour}
        onContinueClick={onQ3TourContinueClick}
        onComplete={completeQ3Tour}
        onSlideChange={onQ3TourSlideChange}
      />
    </>
  );
};
