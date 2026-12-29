import React, { type ReactNode, useEffect, useRef, useState } from "react";
import {
  BackHandler,
  Keyboard,
  Platform,
  View,
  type TextInput as NativeTextInput,
} from "react-native";
import {
  Banner,
  BottomSheetHeader,
  BottomSheetScrollView,
  Box,
  Button,
  InteractiveIcon,
  Spinner,
  Tag,
  Text,
  TextInput,
  Timeline,
  TimelineItem,
  TimelineItemBody,
  TimelineItemHeader,
  TimelineItemLeading,
  TimelineItemTitle,
  TimelineItemTrailing,
} from "@ledgerhq/lumen-ui-rnative";
import {
  CheckmarkCircle,
  DeleteCircle,
  Information,
  LedgerLogo,
  Refresh,
} from "@ledgerhq/lumen-ui-rnative/symbols";
import {
  QueuedBottomSheet,
  useBottomSheetBottomInset,
  useBottomSheetFooterInset,
} from "@shared/ui-queued-bottom-sheet";
import { useBottomSheetKeyboardAwareInput } from "@shared/ui-queued-bottom-sheet/keyboard";
import { useTranslation } from "@shared/i18n";
import { InfoState, type InfoStateProps } from "@shared/ui-info-state";
import {
  AgentAvatar,
  AgentHeroAvatar,
  AgentHalftoneScrollView,
  type AgentPageScroll,
  AgentSourceLogo,
  ErrorState,
  LoadingState,
  RisingLine,
} from "@features/platform-agent-intent/native";
import type {
  AgentEnrollmentViewProps,
  AgentProfileSheet,
  EnrollmentAgent,
  EnrollmentProblem,
} from "./types";

type ReviewProps = Extract<AgentEnrollmentViewProps, { status: "review" }>;
type PageProps = Readonly<{
  headerHeight: number;
  scrollY?: AgentPageScroll;
  isFocused?: boolean;
}>;
type DeliveryProps = Extract<AgentEnrollmentViewProps, { status: "delivery" }>;
type BannerProblem = Exclude<EnrollmentProblem, { kind: "declined" }>;

const MONOSPACE_FONT = Platform.select({ ios: "Menlo", default: "monospace" });
const SHEET_BOTTOM_SPACING = 24;
const EDIT_BUTTON_MIN_WIDTH = 91;

function EnrollmentInfoState(props: InfoStateProps) {
  return (
    <Box lx={{ flex: 1, paddingHorizontal: "s16" }}>
      <InfoState {...props} />
    </Box>
  );
}

function SectionTitle({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Text typography="heading5SemiBold" lx={{ color: "base" }}>
      {children}
    </Text>
  );
}

function ReviewHeader({
  agent,
  recovery,
  canEditName,
  onEditName,
}: Readonly<{
  agent: EnrollmentAgent;
  recovery: boolean;
  canEditName: boolean;
  onEditName: () => void;
}>) {
  const { t } = useTranslation();
  return (
    <Box lx={{ alignItems: "center", gap: "s16" }} style={{ paddingTop: 28 }}>
      <AgentHeroAvatar
        avatar={agent.avatar}
        size={96}
        replayLabel={t("agentIntent.replayAvatar", { name: agent.name })}
      />
      <Box lx={{ alignItems: "center", gap: "s4", paddingTop: "s12" }}>
        <RisingLine avatar={agent.avatar} line={0}>
          <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
            {t(
              recovery ? "agentIntent.enrollment.recoverTitle" : "agentIntent.enrollment.newTitle",
            )}
          </Text>
        </RisingLine>
        <RisingLine avatar={agent.avatar} line={1}>
          <Text
            typography="heading4SemiBold"
            lx={{ color: "base", textAlign: "center" }}
            numberOfLines={1}
          >
            {agent.name}
          </Text>
        </RisingLine>
      </Box>
      <RisingLine avatar={agent.avatar} line={2}>
        <Button
          appearance="gray"
          size="sm"
          style={{ minWidth: EDIT_BUTTON_MIN_WIDTH }}
          disabled={!canEditName}
          onPress={onEditName}
          testID="agent-intent-enrollment-edit-name"
        >
          {t("agentIntent.enrollment.edit")}
        </Button>
      </RisingLine>
    </Box>
  );
}

function IntentPath({ agent, recovery }: Readonly<{ agent: EnrollmentAgent; recovery: boolean }>) {
  const { t } = useTranslation();
  return (
    <Box lx={{ gap: "s8" }} testID="agent-intent-enrollment-steps">
      <SectionTitle>{t("agentIntent.enrollment.intentPath")}</SectionTitle>
      <Timeline>
        <TimelineItem status="success">
          <TimelineItemHeader>
            <TimelineItemLeading>
              <TimelineItemTitle>{t("agentIntent.enrollment.proposedBy")}</TimelineItemTitle>
            </TimelineItemLeading>
          </TimelineItemHeader>
          <TimelineItemBody>
            <Box
              lx={{ flexDirection: "row", alignItems: "center", gap: "s12", paddingVertical: "s8" }}
            >
              <AgentSourceLogo source={agent.source} size={40} />
              <Box lx={{ flex: 1 }}>
                <Text typography="body1SemiBold" lx={{ color: "base" }}>
                  {agent.sourceLabel}
                </Text>
                <Text typography="body2" lx={{ color: "muted" }}>
                  {t("agentIntent.detail.agentId", { id: agent.agentId })}
                </Text>
              </Box>
            </Box>
          </TimelineItemBody>
        </TimelineItem>
        <TimelineItem status="pending">
          <TimelineItemHeader>
            <TimelineItemLeading>
              <TimelineItemTitle numberOfLines={2}>
                {t(
                  recovery
                    ? "agentIntent.enrollment.recoverStep"
                    : "agentIntent.enrollment.approveStep",
                )}
              </TimelineItemTitle>
            </TimelineItemLeading>
            <TimelineItemTrailing>
              <Tag label={t("agentIntent.enrollment.deviceAction")} appearance="gray" size="sm" />
            </TimelineItemTrailing>
          </TimelineItemHeader>
          {recovery ? (
            <TimelineItemBody>
              <Text typography="body3" lx={{ color: "muted" }}>
                {t("agentIntent.enrollment.recoverDescription")}
              </Text>
            </TimelineItemBody>
          ) : null}
        </TimelineItem>
      </Timeline>
    </Box>
  );
}

function AgentIdSection({
  agentId,
  onShowInfo,
}: Readonly<{ agentId: string; onShowInfo: () => void }>) {
  const { t } = useTranslation();
  return (
    <Box lx={{ gap: "s12" }} testID="agent-intent-enrollment-agent-id">
      <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s4" }}>
        <SectionTitle>{t("agentIntent.enrollment.agentId")}</SectionTitle>
        <InteractiveIcon
          iconType="stroked"
          size={20}
          icon={Information}
          accessibilityLabel={t("agentIntent.enrollment.agentIdInfo")}
          onPress={onShowInfo}
          testID="agent-intent-enrollment-agent-id-info"
        />
      </Box>
      <Text
        typography="body2"
        lx={{ color: "muted" }}
        // Menlo has no medium weight and would turn bold.
        style={{ fontFamily: MONOSPACE_FONT, fontWeight: "400" }}
        selectable
      >
        {agentId}
      </Text>
    </Box>
  );
}

function AgentIdInfoContent({ onClose }: Readonly<{ onClose: () => void }>) {
  useCloseSheetOnAndroidBack(onClose);
  const { t } = useTranslation();
  const bottomInset = useBottomSheetBottomInset();
  return (
    <BottomSheetScrollView
      contentContainerStyle={{ paddingBottom: bottomInset + SHEET_BOTTOM_SPACING }}
      showsVerticalScrollIndicator={false}
    >
      <BottomSheetHeader density="expanded" title={t("agentIntent.enrollment.agentId")} />
      <Text typography="body1" lx={{ color: "base" }}>
        {t("agentIntent.enrollment.agentIdDescription")}
      </Text>
    </BottomSheetScrollView>
  );
}

function AgentIdInfoSheet({ isOpen, onClose }: Readonly<{ isOpen: boolean; onClose: () => void }>) {
  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      onClose={onClose}
      enableDynamicSizing
      contentHasBottomSpace
      testID="agent-intent-enrollment-agent-id-sheet"
    >
      {isOpen ? <AgentIdInfoContent onClose={onClose} /> : null}
    </QueuedBottomSheet>
  );
}

function AboutAgent({
  agent,
  isBusy,
  onEditDescription,
}: Readonly<{ agent: EnrollmentAgent; isBusy: boolean; onEditDescription: () => void }>) {
  const { t } = useTranslation();
  return (
    <Box lx={{ gap: "s12", alignItems: "flex-start" }} testID="agent-intent-enrollment-role">
      <SectionTitle>{t("agentIntent.detail.about")}</SectionTitle>
      <Text typography="body2" lx={{ color: "muted" }}>
        {agent.description}
        {agent.isDescriptionWrittenByAgent ? (
          <Text typography="body2" lx={{ color: "mutedSubtle" }}>
            {` (${t("agentIntent.enrollment.generatedByAgent")})`}
          </Text>
        ) : null}
      </Text>
      <Button
        appearance="gray"
        size="sm"
        disabled={isBusy}
        onPress={onEditDescription}
        testID="agent-intent-enrollment-edit-description"
      >
        {t("agentIntent.enrollment.editDescription")}
      </Button>
    </Box>
  );
}

function AgentProfileForm({
  sheet,
  isNameWrittenByAgent,
}: Readonly<{ sheet: AgentProfileSheet; isNameWrittenByAgent: boolean }>) {
  useCloseSheetOnAndroidBack(sheet.onCancel);
  const { t } = useTranslation();
  const footerInset = useBottomSheetFooterInset();
  const inputRef = useRef<NativeTextInput>(null);
  const keyboardAwareProps = useBottomSheetKeyboardAwareInput(inputRef);
  // Save rises with the keyboard in this fixed-height sheet and would cover a field below the image.
  const [isInputFocused, setIsInputFocused] = useState(false);
  useEffect(() => {
    // Android's back button closes the keyboard but leaves the field focused.
    const subscription = Keyboard.addListener("keyboardDidHide", () => {
      inputRef.current?.blur();
      setIsInputFocused(false);
    });
    return () => subscription.remove();
  }, []);
  const isDescription = sheet.field === "description";
  const label = t(
    isDescription
      ? "agentIntent.enrollment.editProfile.descriptionTitle"
      : "agentIntent.enrollment.editProfile.nameLabel",
  );
  const fieldTitleKey = isDescription
    ? "agentIntent.enrollment.editProfile.descriptionTitle"
    : "agentIntent.enrollment.editProfile.nameTitle";
  const title = t(
    sheet.image ? "agentIntent.enrollment.editProfile.imageOrNameTitle" : fieldTitleKey,
  );
  return (
    <BottomSheetScrollView
      contentContainerStyle={{ paddingBottom: footerInset + SHEET_BOTTOM_SPACING }}
      keyboardShouldPersistTaps="handled"
      testID="agent-intent-enrollment-profile-form"
    >
      <BottomSheetHeader density="expanded" title={title} />
      {sheet.image && !isInputFocused ? (
        <Box lx={{ alignItems: "center", gap: "s16", paddingBottom: "s24" }}>
          <AgentAvatar avatar={sheet.image.avatar} size={96} />
          <Button
            appearance="gray"
            size="md"
            icon={Refresh}
            onPress={sheet.image.onGenerate}
            testID="agent-intent-enrollment-generate-image"
          >
            {t("agentIntent.enrollment.editProfile.generateImage")}
          </Button>
        </Box>
      ) : null}
      <Box lx={{ gap: "s8" }}>
        <TextInput
          ref={inputRef}
          label={label}
          value={sheet.text}
          onChangeText={sheet.onChangeText}
          maxCount={sheet.maxLength}
          status={sheet.text.length > sheet.maxLength ? "error" : undefined}
          multiline={isDescription}
          minLines={isDescription ? 4 : undefined}
          // The keyboard would cover the image the user came to change.
          autoFocus={!sheet.image}
          testID="agent-intent-enrollment-profile-input"
          onFocus={event => {
            setIsInputFocused(true);
            keyboardAwareProps.onFocus(event);
          }}
          onBlur={event => {
            setIsInputFocused(false);
            keyboardAwareProps.onBlur(event);
          }}
        />
        {isDescription ? null : (
          <Text typography="body3" lx={{ color: "mutedSubtle" }}>
            {t(
              isNameWrittenByAgent
                ? "agentIntent.enrollment.editProfile.nameDisclaimer"
                : "agentIntent.enrollment.editProfile.editedNameDisclaimer",
            )}
          </Text>
        )}
      </Box>
    </BottomSheetScrollView>
  );
}

function AgentProfileSaveButton({
  canSave,
  onSave,
}: Readonly<Pick<AgentProfileSheet, "canSave" | "onSave">>) {
  const { t } = useTranslation();
  return (
    <Button
      appearance="base"
      size="lg"
      isFull
      disabled={!canSave}
      onPress={onSave}
      testID="agent-intent-enrollment-profile-save"
    >
      {t("agentIntent.enrollment.editProfile.save")}
    </Button>
  );
}

/** For a sheet's content, which exists only while the sheet is shown: a queued one must not react. */
function useCloseSheetOnAndroidBack(onClose: () => void) {
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [onClose]);
}

function AgentProfileEditSheet({
  sheet,
  isNameWrittenByAgent,
}: Readonly<{ sheet: AgentProfileSheet | undefined; isNameWrittenByAgent: boolean }>) {
  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={sheet !== undefined}
      onClose={sheet?.onCancel}
      // Fixed height: a content-sized sheet re-snaps behind the keyboard (see the package README).
      snapPoints="fullWithOffset"
      footer={
        sheet ? <AgentProfileSaveButton canSave={sheet.canSave} onSave={sheet.onSave} /> : null
      }
      testID="agent-intent-enrollment-profile-sheet"
    >
      {sheet ? (
        <AgentProfileForm
          key={sheet.field}
          sheet={sheet}
          isNameWrittenByAgent={isNameWrittenByAgent}
        />
      ) : null}
    </QueuedBottomSheet>
  );
}

function Capabilities({
  title,
  items,
  icon: Icon,
  color,
  testID,
}: Readonly<{
  title: string;
  items: readonly string[];
  icon: typeof CheckmarkCircle;
  color: "success" | "error";
  testID: string;
}>) {
  return (
    <Box lx={{ gap: "s12" }} testID={testID}>
      <SectionTitle>{title}</SectionTitle>
      <Box>
        {items.map(item => (
          <Box
            key={item}
            lx={{
              flexDirection: "row",
              alignItems: "center",
              gap: "s12",
              paddingHorizontal: "s8",
              paddingVertical: "s4",
            }}
          >
            <Icon size={24} color={color} />
            <Text typography="body2" lx={{ flex: 1, color: "muted" }}>
              {item}
            </Text>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

function AgentDetails({
  agent,
  recovery,
  isBusy,
  onEditDescription,
}: Readonly<{
  agent: EnrollmentAgent;
  recovery: boolean;
  isBusy: boolean;
  onEditDescription: () => void;
}>) {
  const { t } = useTranslation();
  return (
    <>
      <AboutAgent agent={agent} isBusy={isBusy} onEditDescription={onEditDescription} />
      <Box lx={{ gap: "s12" }}>
        <Capabilities
          title={t("agentIntent.enrollment.cannotDo.title")}
          items={[
            t("agentIntent.enrollment.cannotDo.funds"),
            t("agentIntent.enrollment.cannotDo.keys"),
          ]}
          icon={DeleteCircle}
          color="error"
          testID="agent-intent-enrollment-cannot-do"
        />
        {recovery ? null : (
          <Capabilities
            title={t("agentIntent.enrollment.canDo.title")}
            items={[
              t("agentIntent.enrollment.canDo.accounts"),
              t("agentIntent.enrollment.canDo.intents"),
            ]}
            icon={CheckmarkCircle}
            color="success"
            testID="agent-intent-enrollment-can-do"
          />
        )}
      </Box>
      {recovery ? null : (
        <Text typography="body4" lx={{ color: "muted" }}>
          {t("agentIntent.enrollment.disclaimer")}
        </Text>
      )}
    </>
  );
}

function ProblemBanner({
  problem,
  onContinue,
}: Readonly<{ problem: BannerProblem; onContinue: () => void }>) {
  const { t } = useTranslation();
  switch (problem.kind) {
    case "unreachable":
      return (
        <Banner
          appearance="error"
          title={t("agentIntent.enrollment.unreachable.title")}
          description={t("agentIntent.enrollment.unreachable.description")}
          testID="agent-intent-enrollment-unreachable"
        />
      );
    case "failed":
      return (
        <Banner
          appearance="error"
          description={t(`agentIntent.enrollment.failed.${problem.reason}`)}
          testID="agent-intent-enrollment-failed"
        />
      );
    case "profile":
      return (
        <Banner
          appearance="warning"
          title={t("agentIntent.enrollment.profileFailed.title")}
          description={t("agentIntent.enrollment.profileFailed.description")}
          primaryAction={
            <Button
              appearance="gray"
              size="sm"
              onPress={onContinue}
              testID="agent-intent-enrollment-continue"
            >
              {t("agentIntent.enrollment.profileFailed.continue")}
            </Button>
          }
          testID="agent-intent-enrollment-profile-failed"
        />
      );
    case "rejectRefused":
      return (
        <Banner
          appearance="warning"
          title={t("agentIntent.enrollment.rejectRefused.title")}
          description={t("agentIntent.enrollment.rejectRefused.description")}
          testID="agent-intent-enrollment-reject-refused"
        />
      );
  }
}

function approveLabelKey(step: ReviewProps["step"], commit: ReviewProps["commit"]) {
  switch (step) {
    case "connecting":
      return "agentIntent.enrollment.connecting";
    case "device":
      return "agentIntent.enrollment.confirmOnDevice";
    case "saving":
      return "agentIntent.enrollment.savingProfile";
    default:
      return commit === "known"
        ? "agentIntent.enrollment.profileFailed.retry"
        : "agentIntent.enrollment.review";
  }
}

function ReviewFooter({
  step,
  commit,
  problem,
  canApprove,
  onApprove,
  onReject,
  onContinue,
}: Omit<ReviewProps, "problem"> & Readonly<{ problem: BannerProblem | undefined }>) {
  const { t } = useTranslation();
  const busy = step !== "review";
  const approving = busy && step !== "rejecting";
  const rejectLabelKey =
    step === "rejecting" ? "agentIntent.enrollment.rejecting" : "agentIntent.enrollment.reject";
  return (
    <Box lx={{ gap: "s16", paddingHorizontal: "s16", paddingVertical: "s24" }}>
      {problem ? <ProblemBanner problem={problem} onContinue={onContinue} /> : null}
      <Button
        appearance="base"
        size="lg"
        isFull
        icon={LedgerLogo}
        disabled={!canApprove || busy}
        loading={approving}
        onPress={onApprove}
        testID="agent-intent-enrollment-approve"
      >
        {t(approveLabelKey(step, commit))}
      </Button>
      {commit === "none" ? (
        <Button
          appearance="red"
          size="lg"
          isFull
          disabled={busy}
          loading={step === "rejecting"}
          onPress={onReject}
          testID="agent-intent-enrollment-reject"
        >
          {t(rejectLabelKey)}
        </Button>
      ) : null}
    </Box>
  );
}

function DeclinedContent({
  recovery,
  onClose,
  onTryAgain,
}: Readonly<{ recovery: boolean; onClose: () => void; onTryAgain: () => void }>) {
  useCloseSheetOnAndroidBack(onClose);
  const { t } = useTranslation();
  const bottomInset = useBottomSheetBottomInset();
  return (
    <BottomSheetScrollView
      contentContainerStyle={{ paddingBottom: bottomInset + SHEET_BOTTOM_SPACING }}
      showsVerticalScrollIndicator={false}
    >
      <BottomSheetHeader />
      <InfoState
        preset="error"
        size="hug"
        title={t("agentIntent.enrollment.declined.title")}
        description={t(
          recovery
            ? "agentIntent.enrollment.declined.recoveryDescription"
            : "agentIntent.enrollment.declined.description",
        )}
        primaryCta={{
          label: t("common.close"),
          onPress: onClose,
          testID: "agent-intent-enrollment-declined-close",
        }}
        secondaryCta={{
          label: t("common.tryAgain"),
          onPress: onTryAgain,
          testID: "agent-intent-enrollment-declined-try-again",
        }}
      />
    </BottomSheetScrollView>
  );
}

function DeclinedSheet({
  isOpen,
  recovery,
  onClose,
  onTryAgain,
}: Readonly<{ isOpen: boolean; recovery: boolean; onClose: () => void; onTryAgain: () => void }>) {
  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={isOpen}
      onClose={onClose}
      enableDynamicSizing
      contentHasBottomSpace
      testID="agent-intent-enrollment-declined"
    >
      {isOpen ? (
        <DeclinedContent recovery={recovery} onClose={onClose} onTryAgain={onTryAgain} />
      ) : null}
    </QueuedBottomSheet>
  );
}

function Review(props: ReviewProps & PageProps) {
  const {
    agent,
    recovery,
    step,
    canEditName,
    profileSheet,
    onEditName,
    onEditDescription,
    isAgentIdInfoOpen,
    onShowAgentIdInfo,
    onHideAgentIdInfo,
    problem,
    onApprove,
    onDismissProblem,
    headerHeight,
    scrollY,
    isFocused,
  } = props;
  const { t } = useTranslation();
  const isBusy = step !== "review";
  const isDeclined = problem?.kind === "declined";
  return (
    <Box lx={{ flex: 1 }} testID="agent-intent-enrollment-review">
      <AgentHalftoneScrollView
        avatar={agent.avatar}
        headerHeight={headerHeight}
        contentStyle={{ paddingHorizontal: 16, paddingBottom: 16, gap: 24 }}
        hero={
          <ReviewHeader
            agent={agent}
            recovery={recovery}
            canEditName={!isBusy && canEditName}
            onEditName={onEditName}
          />
        }
        collapsedTitle={t(
          recovery ? "agentIntent.enrollment.recoverTitle" : "agentIntent.enrollment.newTitle",
        )}
        scrollY={scrollY}
        isFocused={isFocused}
        testID="agent-intent-enrollment-review-content"
      >
        <RisingLine avatar={agent.avatar} line={3}>
          <Box lx={{ gap: "s32" }}>
            <IntentPath agent={agent} recovery={recovery} />
            <AgentIdSection agentId={agent.agentId} onShowInfo={onShowAgentIdInfo} />
            <AgentDetails
              agent={agent}
              recovery={recovery}
              isBusy={isBusy}
              onEditDescription={onEditDescription}
            />
          </Box>
        </RisingLine>
      </AgentHalftoneScrollView>
      <ReviewFooter {...props} problem={isDeclined ? undefined : problem} />
      <AgentIdInfoSheet isOpen={isAgentIdInfoOpen} onClose={onHideAgentIdInfo} />
      <AgentProfileEditSheet
        sheet={profileSheet}
        isNameWrittenByAgent={agent.isNameWrittenByAgent}
      />
      <DeclinedSheet
        isOpen={isDeclined}
        recovery={recovery}
        onClose={onDismissProblem}
        onTryAgain={onApprove}
      />
    </Box>
  );
}

function Delivery({ delivery, recovery, onRetry, onOpenAgent }: DeliveryProps) {
  const { t } = useTranslation();
  const enrolledTitle = t(
    recovery
      ? "agentIntent.enrollment.delivery.recovered"
      : "agentIntent.enrollment.delivery.enrolled",
  );
  const goToAgent = {
    label: t("agentIntent.enrollment.delivery.goToAgent"),
    onPress: onOpenAgent,
  };
  switch (delivery) {
    case "delivering":
      return (
        <Box
          lx={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: "s16",
            padding: "s16",
          }}
          testID="agent-intent-enrollment-delivering"
        >
          <Text typography="heading5SemiBold" lx={{ color: "base", textAlign: "center" }}>
            {enrolledTitle}
          </Text>
          <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
            {t("agentIntent.enrollment.delivery.delivering")}
          </Text>
          <Spinner size={24} />
        </Box>
      );
    case "delivered":
      return (
        <EnrollmentInfoState
          preset="success"
          title={enrolledTitle}
          description={t("agentIntent.enrollment.delivery.delivered")}
          primaryCta={{
            label: t("agentIntent.enrollment.delivery.continue"),
            onPress: onOpenAgent,
          }}
          testID="agent-intent-enrollment-delivered"
        />
      );
    case "failed":
      return (
        <EnrollmentInfoState
          preset="error"
          title={enrolledTitle}
          description={t("agentIntent.enrollment.delivery.failed")}
          primaryCta={{
            label: t("agentIntent.enrollment.delivery.retry"),
            onPress: onRetry,
            testID: "agent-intent-enrollment-retry-delivery",
          }}
          secondaryCta={goToAgent}
          testID="agent-intent-enrollment-delivery-failed"
        />
      );
    case "expired":
      return (
        <EnrollmentInfoState
          preset="error"
          title={t("agentIntent.enrollment.delivery.expiredTitle")}
          description={t(
            recovery
              ? "agentIntent.enrollment.delivery.expiredRecovered"
              : "agentIntent.enrollment.delivery.expiredEnrolled",
          )}
          primaryCta={goToAgent}
          testID="agent-intent-enrollment-expired"
        />
      );
  }
}

function AgentEnrollmentContent(props: Exclude<AgentEnrollmentViewProps, ReviewProps>) {
  const { t } = useTranslation();
  switch (props.status) {
    case "loading":
      return <LoadingState />;
    case "error":
      return (
        <ErrorState description={t("agentIntent.error.description")} onRetry={props.onRetry} />
      );
    case "invalid":
      return (
        <EnrollmentInfoState
          preset="error"
          title={t("agentIntent.enrollment.invalidTitle")}
          description={t(
            `agentIntent.enrollment.invalidReason.${props.recovery ? "recovery" : "enrollment"}.${props.reason}`,
          )}
          primaryCta={{
            label: t("common.tryAgain"),
            onPress: props.onRetry,
            testID: "agent-intent-enrollment-check-link-again",
          }}
          secondaryCta={{
            label: t("common.close"),
            onPress: props.onClose,
            testID: "agent-intent-enrollment-close",
          }}
          testID="agent-intent-enrollment-invalid"
        />
      );
    case "alreadyAdded":
      return (
        <EnrollmentInfoState
          preset="error"
          title={t("agentIntent.enrollment.alreadyAdded.title")}
          description={t("agentIntent.enrollment.alreadyAdded.description", { name: props.name })}
          primaryCta={{
            label: t("agentIntent.enrollment.alreadyAdded.goToAgent", { name: props.name }),
            onPress: props.onOpenAgent,
          }}
          secondaryCta={{
            label: t("common.close"),
            onPress: props.onClose,
            testID: "agent-intent-enrollment-close",
          }}
          testID="agent-intent-enrollment-already-added"
        />
      );
    case "delivery":
      return <Delivery {...props} />;
  }
}

export function AgentEnrollmentView(props: AgentEnrollmentViewProps & PageProps) {
  if (props.status === "review") return <Review {...props} />;
  return (
    <View style={{ flex: 1, marginTop: props.headerHeight }}>
      <AgentEnrollmentContent {...props} />
    </View>
  );
}
