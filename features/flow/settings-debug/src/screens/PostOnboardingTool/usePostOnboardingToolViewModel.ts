import { usePostOnboardingToolLabels } from "../../copy/usePostOnboardingToolLabels";
import {
  POST_ONBOARDING_TOOL_DEVICES,
  POST_ONBOARDING_TOOL_RECOVER_STATES,
} from "../../model/postOnboardingToolVocabulary";
import type { PostOnboardingToolPort } from "../../ports";
import type { PostOnboardingToolProps } from "./PostOnboardingTool.types";
import { POST_ONBOARDING_TOOL_TEST_IDS as TEST_IDS } from "./postOnboardingToolTestIds";
import type {
  PostOnboardingToolGroupViewProps,
  PostOnboardingToolRowViewProps,
  PostOnboardingToolViewProps,
} from "./PostOnboardingToolView.types";

const START_MODES = [true, false] as const;

type Labels = ReturnType<typeof usePostOnboardingToolLabels>;

function startRows(port: PostOnboardingToolPort, labels: Labels): PostOnboardingToolRowViewProps[] {
  return POST_ONBOARDING_TOOL_DEVICES.flatMap(device =>
    START_MODES.map(mock => {
      const testID = TEST_IDS.start(device, mock);
      return {
        id: testID,
        ...labels.start(device, mock),
        trailing: {
          type: "button",
          label: labels.startButton,
          onSelect: () => port.startPostOnboarding({ device, mock }),
        },
        testID,
      } as const;
    }),
  );
}

function onboardingDateRows(
  port: PostOnboardingToolPort,
  labels: Labels,
): PostOnboardingToolRowViewProps[] {
  const { onboardingDate: copy } = labels;
  return [
    {
      id: TEST_IDS.setOnboardingDate,
      title: copy.setTitle,
      description: copy.current(port.onboardingDate?.toISOString() ?? null),
      trailing: {
        type: "button",
        label: copy.setButton,
        onSelect: () => port.setOnboardingDate(new Date()),
      },
      testID: TEST_IDS.setOnboardingDate,
    },
    {
      id: TEST_IDS.resetOnboardingDate,
      title: copy.resetTitle,
      description: copy.resetDescription,
      trailing: {
        type: "button",
        label: copy.resetButton,
        onSelect: () => port.setOnboardingDate(null),
      },
      testID: TEST_IDS.resetOnboardingDate,
    },
  ];
}

function optionalGroups(
  port: PostOnboardingToolPort,
  labels: Labels,
): PostOnboardingToolGroupViewProps[] {
  const { openHub, setRecoverState } = port;
  const hub: PostOnboardingToolGroupViewProps[] = openHub
    ? [
        {
          id: "hub",
          title: labels.groups.hub,
          rows: [
            {
              id: TEST_IDS.openHub,
              ...labels.openHub,
              trailing: { type: "chevron", onSelect: openHub },
              testID: TEST_IDS.openHub,
            },
          ],
        },
      ]
    : [];
  const recover: PostOnboardingToolGroupViewProps[] = setRecoverState
    ? [
        {
          id: "recover",
          title: labels.groups.recover,
          rows: POST_ONBOARDING_TOOL_RECOVER_STATES.map(state => ({
            id: TEST_IDS.recover(state),
            ...labels.recover(state),
            trailing: {
              type: "button",
              label: labels.recoverButton,
              onSelect: () => setRecoverState(state),
            },
            testID: TEST_IDS.recover(state),
          })),
        },
      ]
    : [];
  return [...hub, ...recover];
}

export function usePostOnboardingToolViewModel({
  port,
  onBack,
  testID = TEST_IDS.screen,
}: PostOnboardingToolProps): PostOnboardingToolViewProps {
  const labels = usePostOnboardingToolLabels();

  return {
    groups: [
      { id: "start", title: labels.groups.start, rows: startRows(port, labels) },
      {
        id: "onboardingDate",
        title: labels.groups.onboardingDate,
        rows: onboardingDateRows(port, labels),
      },
      ...optionalGroups(port, labels),
    ],
    header: onBack && { title: labels.title, backLabel: labels.back, onBack },
    testID,
  };
}
