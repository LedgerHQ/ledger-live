import { useCallback, useMemo, useState } from "react";
import type { InfoStatePreset } from "@shared/ui-info-state";
import { useInfoStateToolLabels } from "../../copy/useInfoStateToolLabels";
import { INFO_STATE_TOOL_TEST_IDS } from "./infoStateToolTestIds";
import type {
  InfoStateControlViewProps,
  InfoStateSize,
  InfoStateToolProps,
  InfoStateToolViewProps,
} from "./InfoStateTool.types";

const PRESETS = [
  "illustration",
  "spot",
  "success",
  "error",
  "info",
  "text",
] as const satisfies readonly InfoStatePreset[];
const SIZES = ["full-height", "hug"] as const satisfies readonly InfoStateSize[];
const CYCLE_PRESETS = [
  "error",
  "info",
  "success",
  "text",
] as const satisfies readonly InfoStatePreset[];

export function useInfoStateToolBaseViewModel({
  testID = INFO_STATE_TOOL_TEST_IDS.root,
}: InfoStateToolProps): InfoStateToolViewProps {
  const labels = useInfoStateToolLabels();
  const [preset, setPreset] = useState<InfoStatePreset>("success");
  const [size, setSize] = useState<InfoStateSize>("full-height");
  const [showTitle, setShowTitle] = useState(true);
  const [showDescription, setShowDescription] = useState(true);
  const [showBanner, setShowBanner] = useState(false);
  const [showPrimaryCta, setShowPrimaryCta] = useState(true);
  const [showSecondaryCta, setShowSecondaryCta] = useState(true);
  const [useLongTitle, setUseLongTitle] = useState(false);
  const [useLongDescription, setUseLongDescription] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isCyclePreviewOpen, setIsCyclePreviewOpen] = useState(false);
  const [cycleIndex, setCycleIndex] = useState(0);

  const toggle = useCallback(
    (id: string, label: string, enabled: boolean, set: (value: boolean) => void) => ({
      id,
      label: labels.toggle(label, enabled),
      selected: enabled,
      onPress: () => set(!enabled),
    }),
    [labels],
  );

  const sections = useMemo(
    () => [
      {
        title: labels.sections.preset,
        controls: PRESETS.map((option): InfoStateControlViewProps => ({
          id: option,
          label: labels.preset(option),
          selected: option === preset,
          onPress: () => setPreset(option),
        })),
      },
      {
        title: labels.sections.size,
        controls: SIZES.map((option): InfoStateControlViewProps => ({
          id: option,
          label: option,
          selected: option === size,
          onPress: () => setSize(option),
        })),
      },
      {
        title: labels.sections.visibility,
        controls: [
          toggle("title", labels.visibility.title, showTitle, setShowTitle),
          toggle("description", labels.visibility.description, showDescription, setShowDescription),
          toggle("banner", labels.visibility.banner, showBanner, setShowBanner),
          toggle("primaryCta", labels.visibility.primaryCta, showPrimaryCta, setShowPrimaryCta),
          toggle(
            "secondaryCta",
            labels.visibility.secondaryCta,
            showSecondaryCta,
            setShowSecondaryCta,
          ),
        ],
      },
      {
        title: labels.sections.copyStress,
        controls: [
          toggle("longTitle", labels.copyStress.longTitle, useLongTitle, setUseLongTitle),
          toggle(
            "longDescription",
            labels.copyStress.longDescription,
            useLongDescription,
            setUseLongDescription,
          ),
        ],
      },
    ],
    [
      labels,
      toggle,
      preset,
      size,
      showTitle,
      showDescription,
      showBanner,
      showPrimaryCta,
      showSecondaryCta,
      useLongTitle,
      useLongDescription,
    ],
  );

  const previewTitle = useLongTitle
    ? labels.preview.longTitle
    : labels.preview.title(labels.preset(preset));
  const previewDescription = useLongDescription
    ? labels.preview.longDescription
    : labels.preview.description;

  const cyclePreset = CYCLE_PRESETS[cycleIndex];
  const nextCyclePreset = CYCLE_PRESETS[(cycleIndex + 1) % CYCLE_PRESETS.length];

  const openCyclePreview = useCallback(() => {
    setCycleIndex(0);
    setIsCyclePreviewOpen(true);
  }, []);

  return {
    intro: labels.intro,
    controlsTitle: labels.controls,
    sections,
    openPreview: { label: labels.openPreview, onPress: () => setIsPreviewOpen(true) },
    openCyclePreview: { label: labels.openCyclePreview, onPress: openCyclePreview },
    preview: {
      open: isPreviewOpen,
      onOpenChange: setIsPreviewOpen,
      preset,
      content: {
        size,
        title: showTitle ? previewTitle : undefined,
        description: showDescription ? previewDescription : undefined,
        banner: showBanner
          ? {
              title: labels.preview.banner.title,
              description: labels.preview.banner.description,
              appearance: "info",
            }
          : undefined,
        primaryCta: showPrimaryCta
          ? {
              label: labels.preview.primaryCta,
              onPress: () => undefined,
              testID: INFO_STATE_TOOL_TEST_IDS.primaryCta,
            }
          : undefined,
        secondaryCta: showSecondaryCta
          ? {
              label: labels.preview.secondaryCta,
              onPress: () => undefined,
              testID: INFO_STATE_TOOL_TEST_IDS.secondaryCta,
            }
          : undefined,
      },
      containerTestID: INFO_STATE_TOOL_TEST_IDS.previewContainer,
      testID: INFO_STATE_TOOL_TEST_IDS.preview,
    },
    cyclePreview: {
      open: isCyclePreviewOpen,
      onOpenChange: setIsCyclePreviewOpen,
      preset: cyclePreset,
      content: {
        size: "hug",
        title: labels.cycle.title(labels.preset(cyclePreset)),
        description: labels.cycle.description,
        primaryCta: {
          label: labels.cycle.next(labels.preset(nextCyclePreset)),
          onPress: () => setCycleIndex(index => (index + 1) % CYCLE_PRESETS.length),
          testID: INFO_STATE_TOOL_TEST_IDS.cycleNextCta,
        },
      },
      containerTestID: INFO_STATE_TOOL_TEST_IDS.cyclePreviewContainer,
      testID: INFO_STATE_TOOL_TEST_IDS.cyclePreview,
    },
    testID,
  };
}
