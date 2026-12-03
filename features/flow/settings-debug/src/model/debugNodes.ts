import {
  alphabeticalMenuSection,
  desktopTool,
  leadingSharedTool,
  menuSection,
  mobileTool,
  redirectSection,
  sharedTool,
} from "./debugNodeBuilders";

export const DEBUG_NODES = [
  ...redirectSection("devtools", "Tools", "devTools", [sharedTool("devTools", "Tools")]),

  ...alphabeticalMenuSection("featuresAndFlows", "Grid", [
    mobileTool("swap", "Refresh", ["qa"]),
    mobileTool("snackbars", "MessageChat", ["ui"]),
    mobileTool("tooltip", "Information", ["ui"]),
    mobileTool("termsOfUse", "File", ["ui"]),
    mobileTool("transactionsAlerts", "Bell", ["ui"]),
    sharedTool("startTour", "Compass", ["qa"]),
    sharedTool("lottie", "Play", ["ui"]),
    mobileTool("videos", "Play", ["ui"]),
    mobileTool("queuedDrawers", "Grid2", ["ui"]),
    mobileTool("payContactSuccess", "LockCheckSuccess", ["ui"]),
    mobileTool("sendSuccess", "LockCheckSuccess", ["ui"]),
    sharedTool("deviceIntentExecutor", "Nano", ["device", "qa"]),
    sharedTool("infoState", "Information", ["ui"]),
    sharedTool("deviceActionContent", "Nano", ["device", "ui"]),
    mobileTool("deviceOnboarding", "Nano", ["device", "qa"]),
    mobileTool("osUpdates", "Download", ["device"]),
    mobileTool("firmwareUpdate", "Download", ["device"]),
    sharedTool("installSetOfApps", "Download", ["device"]),
    sharedTool("largeScreenUpsell", "Mobile", ["qa"]),
    sharedTool("customLockScreen", "Devices", ["device", "tester", "assets", "graphics"]),
    sharedTool("postOnboarding", "Compass", ["qa"]),
    sharedTool("deviceSimulation", "Devices", ["device", "qa"]),
    mobileTool("productTour", "Compass", ["qa"]),
    sharedTool("contentCards", "Grid2", ["qa"]),
    desktopTool("genericAwarenessModal", "Slideshow", ["qa"]),
    sharedTool("analyticsConsentQa", "ShieldCheck", ["qa"]),
    mobileTool("notificationsPromptQa", "Bell", ["qa"]),
    mobileTool("playground", "Code"),
    mobileTool("moreFeatures", "Grid"),
  ]),

  ...menuSection("configuration", "Settings", [
    leadingSharedTool("featureFlags", "Switch"),
    leadingSharedTool("appToggles", "Switch"),
    leadingSharedTool("env", "Code"),
    leadingSharedTool("coinConfig", "Coins"),
    sharedTool("moreConfiguration", "Settings"),
  ]),

  ...menuSection("connectivity", "Wifi", [
    mobileTool("mockServer", "NetworkWarning", ["device", "network"]),
    mobileTool("httpTransport", "Link", ["network"]),
  ]),

  ...menuSection("debugging", "Bug", [
    mobileTool("logs", "ListEye"),
    mobileTool("applicationState", "DatabaseLock", ["storage"]),
    mobileTool("network", "NetworkWarning", ["network"]),
    mobileTool("crashes", "Warning"),
    mobileTool("storageMigration", "DatabaseLock", ["storage", "destructive"]),
    mobileTool("bluetoothAndLocation", "Bluetooth", ["device"]),
    mobileTool("cameraPermission", "Eye"),
  ]),

  ...menuSection("information", "Information", []),

  ...menuSection("performance", "SpeedFast", [mobileTool("startupPerformance", "SpeedFast")]),

  ...menuSection("generators", "Experiment", [
    sharedTool("mockAccounts", "Wallet", ["destructive"]),
    mobileTool("mockAccountsByType", "Grid", ["destructive"]),
    mobileTool("moreGenerators", "P2p", ["destructive"]),
  ]),
] as const;
