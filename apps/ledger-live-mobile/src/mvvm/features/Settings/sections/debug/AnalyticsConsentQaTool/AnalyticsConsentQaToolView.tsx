import { TrackScreen } from "@shared/analytics-react";
import React from "react";
import { TouchableOpacity } from "react-native";
import {
  Box,
  Button,
  Divider,
  SegmentedControl,
  SegmentedControlButton,
  Switch,
  Tag,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import {
  QA_SCENARIOS,
  SCENARIO_GROUPS,
  VERDICT_META,
  type QaExpectation,
  type QaScenario,
} from "@features/flow-analytics-consent/debug";
import { AnalyticsConsentDrawer } from "LLM/features/AnalyticsConsentDrawer";
import { QaInspectorRow } from "LLM/components/QaInspectorRow";
import { SettingsScrollView } from "@features/flow-settings/native";
import type {
  AnalyticsConsentQaToolViewProps,
  ToggleField,
} from "./AnalyticsConsentQaToolView.types";

function ToggleRow({ field }: Readonly<{ field: ToggleField }>) {
  return (
    <Box
      lx={{
        paddingHorizontal: "s8",
        paddingVertical: "s12",
        borderRadius: "sm",
        marginBottom: "s8",
        gap: "s8",
        borderWidth: "s1",
        borderColor: "muted",
      }}
    >
      <Box
        lx={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "s8",
        }}
      >
        <Text typography="body2SemiBold" lx={{ color: "base", flex: 1 }}>
          {field.label}
        </Text>
        <Tag
          label={field.value ? "On" : "Off"}
          size="sm"
          appearance={field.value ? "success" : "gray"}
        />
      </Box>
      <Box lx={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Switch checked={field.value} onCheckedChange={field.onChange} />
      </Box>
      {field.note ? (
        <Text typography="body3" lx={{ color: "warning" }}>
          {field.note}
        </Text>
      ) : null}
    </Box>
  );
}

function GroupLabel({
  expectation,
  first,
}: Readonly<{ expectation: QaExpectation; first?: boolean }>) {
  const meta = VERDICT_META[expectation];
  return (
    <Box
      lx={{
        flexDirection: "row",
        alignItems: "center",
        gap: "s8",
        marginTop: first ? undefined : "s16",
        marginBottom: "s8",
      }}
    >
      <Tag label={meta.title} size="sm" appearance={meta.tone} />
      <Text typography="body3" lx={{ color: "muted", flex: 1 }}>
        {meta.hint}
      </Text>
    </Box>
  );
}

function QaTabSection({
  tab,
  onTabChange,
  isAlreadyReset,
  onResetAll,
  onApplyScenario,
  storedFields,
  policyVersionField,
  toggleFields,
  featureEnabled,
  onFlagEnabledChange,
}: Pick<
  AnalyticsConsentQaToolViewProps,
  | "tab"
  | "onTabChange"
  | "isAlreadyReset"
  | "onResetAll"
  | "onApplyScenario"
  | "storedFields"
  | "policyVersionField"
  | "toggleFields"
  | "featureEnabled"
  | "onFlagEnabledChange"
>) {
  return (
    <Box lx={{ gap: "s8" }}>
      <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
        <Box lx={{ flex: 1 }}>
          <SegmentedControl
            selectedValue={tab}
            onSelectedChange={onTabChange}
            tabLayout="fit"
            accessibilityLabel="Analytics consent QA sections"
          >
            <SegmentedControlButton value="scenarios">Scenarios</SegmentedControlButton>
            <SegmentedControlButton value="inspect">Inspect</SegmentedControlButton>
          </SegmentedControl>
        </Box>
        <Button appearance="no-background" size="sm" disabled={isAlreadyReset} onPress={onResetAll}>
          Reset all
        </Button>
      </Box>

      {tab === "scenarios" ? (
        <Box>
          {SCENARIO_GROUPS.map((expected: QaExpectation, index: number) => {
            const meta = VERDICT_META[expected];
            return (
              <Box key={expected}>
                <GroupLabel expectation={expected} first={index === 0} />
                <Box lx={{ flexDirection: "row", flexWrap: "wrap", gap: "s8" }}>
                  {QA_SCENARIOS.filter(
                    (scenario: QaScenario) => scenario.expected === expected,
                  ).map((scenario: QaScenario) => (
                    <TouchableOpacity
                      key={scenario.id}
                      activeOpacity={0.7}
                      style={{ flexBasis: "47%", flexGrow: 1 }}
                      onPress={() => onApplyScenario(scenario)}
                    >
                      <Box
                        lx={{
                          gap: "s8",
                          padding: "s12",
                          borderRadius: "sm",
                          borderWidth: "s1",
                          borderColor: "muted",
                          backgroundColor: "baseTransparent",
                        }}
                      >
                        <Tag label={meta.title} size="sm" appearance={meta.tone} />
                        <Text typography="body2SemiBold" lx={{ color: "base" }}>
                          {scenario.name}
                        </Text>
                        <Text typography="body3" lx={{ color: "muted" }}>
                          {scenario.summary}
                        </Text>
                      </Box>
                    </TouchableOpacity>
                  ))}
                </Box>
              </Box>
            );
          })}
        </Box>
      ) : (
        <Box>
          <Text typography="body3SemiBold" lx={{ color: "muted", marginBottom: "s4" }}>
            Stored on this device
          </Text>
          {storedFields.map(field => (
            <QaInspectorRow key={field.label} field={field} />
          ))}
          <Text
            typography="body3SemiBold"
            lx={{ color: "muted", marginTop: "s16", marginBottom: "s4" }}
          >
            From remote config
          </Text>
          <ToggleRow
            field={{
              label: "Feature flag enabled",
              value: featureEnabled,
              onChange: onFlagEnabledChange,
            }}
          />
          <QaInspectorRow field={policyVersionField} />
          <Text
            typography="body3SemiBold"
            lx={{ color: "muted", marginTop: "s16", marginBottom: "s4" }}
          >
            User preferences
          </Text>
          {toggleFields.map(field => (
            <ToggleRow key={field.label} field={field} />
          ))}
        </Box>
      )}
    </Box>
  );
}

export function AnalyticsConsentQaToolView({
  tab,
  onTabChange,
  verdict,
  headline,
  headlineHint,
  headlineTone,
  reasonLabel,
  trackingEnabled,
  isPreviewMounted,
  previewKey,
  isEligibleForDrawer,
  previewHint,
  onPreviewDrawer,
  ...tabSectionProps
}: AnalyticsConsentQaToolViewProps) {
  return (
    <Box lx={{ flex: 1 }}>
      <TrackScreen category="Settings" name="DebugAnalyticsConsentQA" />
      {isPreviewMounted ? <AnalyticsConsentDrawer key={previewKey} /> : null}
      <SettingsScrollView key={tab}>
        <Box lx={{ paddingHorizontal: "s24", paddingBottom: "s24", paddingTop: "s16", gap: "s16" }}>
          <Box lx={{ backgroundColor: "muted", borderRadius: "md", padding: "s16", gap: "s12" }}>
            <Box lx={{ gap: "s4" }}>
              <Text typography="heading3SemiBold" lx={{ color: headlineTone }}>
                {headline}
              </Text>
              <Text typography="body3" lx={{ color: "muted" }}>
                {headlineHint}
              </Text>
            </Box>

            <Box lx={{ gap: "s8" }}>
              <Box lx={{ gap: "s2" }}>
                <Text typography="body3" lx={{ color: "muted" }}>
                  Reason
                </Text>
                <Text typography="body2SemiBold" lx={{ color: "base" }}>
                  {reasonLabel}
                </Text>
              </Box>
              <Box lx={{ gap: "s2" }}>
                <Text typography="body3" lx={{ color: "muted" }}>
                  Analytics tracking
                </Text>
                <Text
                  typography="body2SemiBold"
                  lx={{ color: trackingEnabled ? "success" : "error" }}
                >
                  {trackingEnabled ? "On" : "Off"}
                  {!trackingEnabled && verdict === "Re-ask" ? " · paused until answered" : ""}
                </Text>
              </Box>
            </Box>

            <Divider />

            <Box lx={{ gap: "s8" }}>
              <Button
                appearance="accent"
                size="sm"
                disabled={!isEligibleForDrawer}
                onPress={onPreviewDrawer}
              >
                Preview drawer
              </Button>
              <Text typography="body3" lx={{ color: "muted" }}>
                {previewHint}
              </Text>
            </Box>
          </Box>

          <QaTabSection tab={tab} onTabChange={onTabChange} {...tabSectionProps} />
        </Box>
      </SettingsScrollView>
    </Box>
  );
}
