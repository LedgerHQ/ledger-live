export const RECEIVE_FLOW = "receive";

const MODULAR_DRAWER_RECEIVE_FLOW = "receive_flow";

export const toTrackingFlow = (flow: string): string =>
  flow === MODULAR_DRAWER_RECEIVE_FLOW ? RECEIVE_FLOW : flow;

/** The `page` values of the receive flow, as the tracking plan names them. */
export const RECEIVE_PAGES = {
  confirmation: "Receive - Confirmation",
  verifyAddress: "Receive - Verify Address Confirmation",
  help: "Receive - Help",
  needMemo: "Receive - Need Memo",
  infraWarning: "Receive - Infra Warning",
  onboardingRequired: "Receive - Onboarding Required",
  activationRequired: "Receive - Activation Required",
} as const;

export type ReceivePage = (typeof RECEIVE_PAGES)[keyof typeof RECEIVE_PAGES];

/**
 * The `source` the apps write themselves. The others are the name of the screen the flow starts
 * from, as the asset picker already sends it.
 */
export const RECEIVE_SOURCES = {
  accountPage: "Account Page",
  assetDetail: "Asset Detail",
  deeplink: "deeplink",
} as const;

/** What every receive event says about the asset: its currency id and its network's. */
export type ReceiveEventContext = Readonly<{
  asset: string;
  network?: string;
  /** The entry point of the flow. */
  source?: string;
}>;

export const receiveEventProps = (
  page: ReceivePage,
  { asset, network, source }: ReceiveEventContext,
) => ({
  page,
  flow: RECEIVE_FLOW,
  asset,
  ...(network !== undefined && { network }),
  ...(source !== undefined && { source }),
});
