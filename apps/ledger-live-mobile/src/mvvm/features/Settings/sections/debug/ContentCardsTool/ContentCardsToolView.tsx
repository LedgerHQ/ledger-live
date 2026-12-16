import React from "react";
import { Box, Button as LumenButton } from "@ledgerhq/lumen-ui-rnative";
import { SettingsScrollView } from "@features/flow-settings/native";
import { QaConsoleDetailSheet } from "./QaConsoleDetailSheet";
import { LandingPagesDetailContent, OverviewSection, PlacementDetailContent } from "./Overview";
import { CardsSection, CardDetailContent } from "./Inspect";
import { BuilderForm } from "./Builder";
import { GenericAwarenessModalFormContent } from "./GenericAwarenessModalFormContent";
import { ContentCardLocation } from "~/dynamicContent/types";
import {
  FEATURE_INTRO_MAX_ITEMS,
  type QaTabId,
  type useContentCardsToolViewModel,
} from "./useContentCardsToolViewModel";

type QaTab = {
  id: QaTabId;
  label: string;
};

const QA_TABS: QaTab[] = [
  { id: "overview", label: "Overview" },
  { id: "inspect", label: "Inspect" },
];

export type ContentCardsToolViewProps = ReturnType<typeof useContentCardsToolViewModel>;

export function ContentCardsToolView({
  activeTab,
  openNotificationCenter,
  selectTab,
  placementDiagnostics,
  otherCategoryDiagnostics,
  selectPlacement,
  selectCategoryLocation,
  openLandingPagesSheet,
  cardsFetched,
  dismissedIds,
  onClearAllDismissed,
  undismissCard,
  allCards,
  unmappedCards,
  eligibilityEvaluations,
  eligibilityContext,
  setSelectedRawCardId,
  copyJson,
  copyCardJson,
  localCardsCount,
  seedAllCount,
  seedAllPresets,
  clearAllLocalCards,
  selectedRawCardTitle,
  isRawCardSheetOpen,
  closeRawCardSheet,
  selectedRawCardDetail,
  detailSheetTitle,
  detailSheetContentKind,
  detailSheetScrollResetKey,
  closeDetailSheet,
  selectedPlacementDiagnostic,
  selectedCategoryDiagnostic,
  buildCreateActionsForPlacement,
  buildCreateActionsForCategoryLocation,
  buildCreateActionsForLandingPageStickyCta,
  getCardGroupsForPlacement,
  landingPageUseCase,
  selectLandingPageUseCase,
  landingPageCategoryCounts,
  landingPageCategoryDiagnostic,
  landingPageStickyCtaDiagnostic,
  activeDetail,
  activeBuilderPreset,
  builderValues,
  builderWarnings,
  applyBuilderPreset,
  updateBuilderValue,
  updateBuilderExtraField,
  addBuiltDebugCard,
  copyPlacementPreview,
  genericAwarenessForm,
  onCreateGenericAwarenessModal,
  copyGenericAwarenessPreview,
  updateGenericAwarenessForm,
  updateGenericAwarenessTrigger,
  addGenericAwarenessItem,
  removeGenericAwarenessItem,
  updateGenericAwarenessItem,
}: Readonly<ContentCardsToolViewProps>) {
  const activeTabContent =
    activeTab === "overview" ? (
      <OverviewSection
        placementDiagnostics={placementDiagnostics}
        otherCategoryDiagnostics={otherCategoryDiagnostics}
        onSelectPlacement={selectPlacement}
        onSelectCategoryLocation={selectCategoryLocation}
        onOpenLandingPages={openLandingPagesSheet}
      />
    ) : (
      <CardsSection
        cardsFetched={cardsFetched}
        dismissedIds={dismissedIds}
        onClearAllDismissed={onClearAllDismissed}
        onUndismiss={undismissCard}
        allCards={allCards}
        unmappedCards={unmappedCards}
        eligibilityEvaluations={eligibilityEvaluations}
        eligibilityContext={eligibilityContext}
        onSelectCard={setSelectedRawCardId}
        onCopyCards={(id, cards) => copyJson(id, cards)}
        localCardsCount={localCardsCount}
        seedAllCount={seedAllCount}
        onSeedAllPresets={seedAllPresets}
        onClearLocalCards={clearAllLocalCards}
      />
    );

  return (
    <>
      <Box lx={{ flex: 1 }}>
        <TabSelector activeTab={activeTab} onSelect={selectTab} />

        {activeTab === "inspect" ? (
          <Box lx={{ flex: 1 }}>{activeTabContent}</Box>
        ) : (
          <SettingsScrollView>{activeTabContent}</SettingsScrollView>
        )}
      </Box>

      <QaConsoleDetailSheet
        title={selectedRawCardTitle}
        isOpen={isRawCardSheetOpen}
        onClose={closeRawCardSheet}
      >
        {selectedRawCardDetail ? (
          <CardDetailContent
            card={selectedRawCardDetail.card}
            isDismissed={selectedRawCardDetail.isDismissed}
            isUnmapped={selectedRawCardDetail.isUnmapped}
            eligibilityEvaluation={selectedRawCardDetail.eligibilityEvaluation}
            eligibilityContext={eligibilityContext}
            onCopy={() => copyCardJson(selectedRawCardDetail.card)}
            onOpenNotificationCenter={openNotificationCenter}
          />
        ) : null}
      </QaConsoleDetailSheet>

      <QaConsoleDetailSheet
        title={detailSheetTitle}
        isOpen={detailSheetContentKind !== undefined}
        onClose={closeDetailSheet}
        scrollResetKey={detailSheetScrollResetKey}
      >
        {detailSheetContentKind === "placement" && selectedPlacementDiagnostic ? (
          <PlacementDetailContent
            location={selectedPlacementDiagnostic.placement}
            status={selectedPlacementDiagnostic.status}
            blockers={selectedPlacementDiagnostic.blockers}
            createActions={buildCreateActionsForPlacement(selectedPlacementDiagnostic.placement)}
            cardGroups={getCardGroupsForPlacement(selectedPlacementDiagnostic.placement)}
            dismissedIds={dismissedIds}
            unmappedCards={unmappedCards}
            onCopyCard={copyCardJson}
            onOpenNotificationCenter={openNotificationCenter}
          />
        ) : null}
        {detailSheetContentKind === "category" && selectedCategoryDiagnostic ? (
          <PlacementDetailContent
            location={selectedCategoryDiagnostic.location}
            status={selectedCategoryDiagnostic.status}
            blockers={selectedCategoryDiagnostic.blockers}
            createActions={buildCreateActionsForCategoryLocation(
              selectedCategoryDiagnostic.location,
            )}
            cardGroups={getCardGroupsForPlacement(selectedCategoryDiagnostic.location)}
            dismissedIds={dismissedIds}
            unmappedCards={unmappedCards}
            onCopyCard={copyCardJson}
            onOpenNotificationCenter={openNotificationCenter}
          />
        ) : null}
        {detailSheetContentKind === "landingPages" ? (
          <LandingPagesDetailContent
            selectedUseCase={landingPageUseCase}
            onSelectUseCase={selectLandingPageUseCase}
            useCaseCounts={landingPageCategoryCounts}
            categoryStatus={landingPageCategoryDiagnostic.status}
            categoryBlockers={landingPageCategoryDiagnostic.blockers}
            categoryCreateActions={buildCreateActionsForCategoryLocation(landingPageUseCase)}
            categoryCardGroups={getCardGroupsForPlacement(landingPageUseCase)}
            stickyCtaStatus={landingPageStickyCtaDiagnostic.status}
            stickyCtaBlockers={landingPageStickyCtaDiagnostic.blockers}
            stickyCtaCreateActions={buildCreateActionsForLandingPageStickyCta(landingPageUseCase)}
            stickyCtaCardGroups={getCardGroupsForPlacement(
              ContentCardLocation.LandingPageStickyCta,
            )}
            dismissedIds={dismissedIds}
            unmappedCards={unmappedCards}
            onCopyCard={copyCardJson}
          />
        ) : null}
        {activeDetail?.type === "builder" ? (
          <BuilderForm
            category={activeDetail.category}
            activePreset={activeBuilderPreset}
            values={builderValues}
            warnings={builderWarnings}
            onSelectPreset={applyBuilderPreset}
            onChange={updateBuilderValue}
            onChangeExtraField={updateBuilderExtraField}
            onCreate={addBuiltDebugCard}
            onCopyPreview={copyPlacementPreview}
          />
        ) : null}
        {detailSheetContentKind === "gam" ? (
          <GenericAwarenessModalFormContent
            form={genericAwarenessForm}
            maxFeatureIntroItems={FEATURE_INTRO_MAX_ITEMS}
            onCreate={onCreateGenericAwarenessModal}
            onCopyPreview={copyGenericAwarenessPreview}
            onChangeField={updateGenericAwarenessForm}
            onChangeTrigger={updateGenericAwarenessTrigger}
            onAddItem={addGenericAwarenessItem}
            onRemoveItem={removeGenericAwarenessItem}
            onChangeItem={updateGenericAwarenessItem}
          />
        ) : null}
      </QaConsoleDetailSheet>
    </>
  );
}

function TabSelector({
  activeTab,
  onSelect,
}: Readonly<{
  activeTab: QaTabId;
  onSelect: (tab: QaTabId) => void;
}>) {
  return (
    <Box
      lx={{
        flexDirection: "row",
        gap: "s8",
        paddingHorizontal: "s24",
        paddingBottom: "s12",
      }}
    >
      {QA_TABS.map(tab => (
        <LumenButton
          key={tab.id}
          size="sm"
          appearance={activeTab === tab.id ? "base" : "gray"}
          onPress={() => onSelect(tab.id)}
          testID={`debug-content-cards-tab-${tab.id}`}
        >
          {tab.label}
        </LumenButton>
      ))}
    </Box>
  );
}
