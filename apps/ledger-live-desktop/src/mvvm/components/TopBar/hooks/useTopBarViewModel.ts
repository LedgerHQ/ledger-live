import { useLocation } from "react-router";
import { useSelector } from "LLD/hooks/redux";
import { shouldShowNightlyLayer } from "LLD/components/NightlyLayer/utils/shouldShowNightlyLayer";
import { hideNightlyLayerSelector } from "~/renderer/reducers/settings";
import { TopBarSlot } from "../types";
import { useActivityIndicator } from "./useActivityIndicator";
import { useDiscreetMode } from "./useDiscreetMode";
import { useExperimentalFeatures } from "./useExperimentalFeatures";
import { useDevTools } from "./useDevTools";
import { useMockServerTransport } from "./useMockServerTransport";
import { useInformationCenter } from "./useInformationCenter";

const useTopBarViewModel = () => {
  const { isOpen: isInformationCenterOpen, onRequestClose: onInformationCenterClose } =
    useInformationCenter();
  const { handleDiscreet, discreetIcon, tooltip: discreetTooltip } = useDiscreetMode();
  const {
    hasAccounts,
    handleSync,
    isRotating,
    icon: activityIndicatorIcon,
    tooltip: activityIndicatorTooltip,
    onTooltipShow: activityIndicatorOnTooltipShow,
  } = useActivityIndicator();
  const {
    isVisible: isExperimentalVisible,
    handleExperimental,
    icon: experimentalIcon,
    tooltip: experimentalTooltip,
  } = useExperimentalFeatures();
  const {
    isVisible: isDevToolsVisible,
    handleDevTools,
    icon: devToolsIcon,
    tooltip: devToolsTooltip,
  } = useDevTools();
  const {
    isVisible: isMockServerVisible,
    handleMockServer,
    handleOpenConfigurationUi: handleMockServerConfigurationUi,
    icon: mockServerIcon,
    tooltip: mockServerTooltip,
    className: mockServerClassName,
  } = useMockServerTransport();

  const hideNightlyLayer = useSelector(hideNightlyLayerSelector);
  const areDeveloperShortcutsHidden =
    hideNightlyLayer && shouldShowNightlyLayer(__PRERELEASE__, __CHANNEL__);

  const location = useLocation();
  const inManager = location.pathname === "/manager";

  const topBarSlots: TopBarSlot[] = [
    ...(isExperimentalVisible && !areDeveloperShortcutsHidden
      ? [
          {
            type: "action" as const,
            action: {
              label: "experimental",
              tooltip: experimentalTooltip,
              icon: experimentalIcon,
              isInteractive: true,
              onClick: handleExperimental,
              appearance: "accent" as const,
            },
          },
        ]
      : []),
    ...(isDevToolsVisible && !areDeveloperShortcutsHidden
      ? [
          {
            type: "action" as const,
            action: {
              label: "devtools",
              tooltip: devToolsTooltip,
              icon: devToolsIcon,
              isInteractive: true,
              onClick: handleDevTools,
              appearance: "accent" as const,
            },
          },
        ]
      : []),
    ...(isMockServerVisible
      ? [
          {
            type: "action" as const,
            action: {
              label: "mock server",
              tooltip: mockServerTooltip,
              tooltipClassName: "max-w-sm text-wrap",
              icon: mockServerIcon,
              isInteractive: true,
              onClick: handleMockServer,
              onContextMenu: handleMockServerConfigurationUi,
              appearance: "accent" as const,
              className: mockServerClassName,
            },
          },
        ]
      : []),
    ...(hasAccounts
      ? [
          {
            type: "action" as const,
            action: {
              label: "synchronize",
              tooltip: activityIndicatorTooltip,
              tooltipClassName: "whitespace-pre-line max-w-md text-wrap break-words",
              icon: activityIndicatorIcon,
              isInteractive: !isRotating,
              onClick: handleSync,
              onTooltipShow: activityIndicatorOnTooltipShow,
            },
          },
        ]
      : []),
    {
      type: "action",
      action: {
        label: "discreet",
        tooltip: discreetTooltip,
        icon: discreetIcon,
        isInteractive: true,
        onClick: handleDiscreet,
      },
    },
    { type: "history" as const },
  ];

  return {
    topBarSlots,
    inManager,
    isInformationCenterOpen,
    onInformationCenterClose,
  };
};

export default useTopBarViewModel;
