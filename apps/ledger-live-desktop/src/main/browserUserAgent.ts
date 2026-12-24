import type { WebContents } from "electron";

type BrandVersion = { brand: string; version: string };
export type UserAgentMetadata = {
  brands: BrandVersion[];
  fullVersionList: BrandVersion[];
  platform: string;
  platformVersion: string;
  architecture: string;
  model: string;
  mobile: boolean;
  bitness: string;
  wow64: boolean;
};

const AUTO_ATTACH = { autoAttach: true, waitForDebuggerOnStart: true, flatten: true };
const METADATA_WORLD_ID = 1001;
const READ_METADATA = `navigator.userAgentData.getHighEntropyValues(["architecture", "bitness", "fullVersionList", "model", "platformVersion", "wow64"])`;

let metadata: UserAgentMetadata | undefined;
let metadataRequest: Promise<void> | undefined;

const ignore = () => {};

/** Attached targets stay paused while we wait. */
const METADATA_TIMEOUT_MS = 1000;

const waitForMetadata = async () => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    metadataRequest,
    new Promise(resolve => {
      timer = setTimeout(resolve, METADATA_TIMEOUT_MS);
    }),
  ]);
  clearTimeout(timer);
};

const isBrandList = (value: unknown): value is BrandVersion[] =>
  Array.isArray(value) &&
  value.every(item => typeof item?.brand === "string" && typeof item?.version === "string");

export function toUserAgentMetadata(values: unknown): UserAgentMetadata | undefined {
  if (typeof values !== "object" || values === null) return undefined;
  const v = values as Record<string, unknown>;
  const strings = ["platform", "platformVersion", "architecture", "model", "bitness"] as const;
  if (!isBrandList(v.brands) || !isBrandList(v.fullVersionList)) return undefined;
  if (!strings.every(key => typeof v[key] === "string")) return undefined;
  if (typeof v.mobile !== "boolean" || typeof v.wow64 !== "boolean") return undefined;
  return {
    brands: v.brands,
    fullVersionList: v.fullVersionList,
    platform: v.platform as string,
    platformVersion: v.platformVersion as string,
    architecture: v.architecture as string,
    model: v.model as string,
    mobile: v.mobile,
    bitness: v.bitness as string,
    wow64: v.wow64,
  };
}

/** An override without metadata blanks `navigator.userAgentData`: read it once from our own renderer. */
export function loadUserAgentMetadata(source: WebContents) {
  metadataRequest ??= source
    .executeJavaScriptInIsolatedWorld(METADATA_WORLD_ID, [{ code: READ_METADATA }])
    .then(
      values => {
        metadata = toUserAgentMetadata(values);
      },
      () => {
        metadataRequest = undefined;
      },
    );
}

/** `setUserAgent` misses cross-origin iframes, workers and renderer-initiated loads: DevTools' override does not. */
export function overrideUserAgent(contents: WebContents, userAgent: string) {
  const cdp = contents.debugger;
  try {
    cdp.attach("1.3");
  } catch {
    return;
  }

  const overrideTarget = async (sessionId?: string) => {
    const send = (method: string, params: object) =>
      cdp.sendCommand(method, params, sessionId).catch(ignore);
    const sendOverride = () =>
      send("Emulation.setUserAgentOverride", {
        userAgent,
        ...(metadata ? { userAgentMetadata: metadata } : {}),
      });
    const hadMetadata = metadata !== undefined;
    await Promise.all([sendOverride(), send("Target.setAutoAttach", AUTO_ATTACH)]);
    if (hadMetadata) return;
    await waitForMetadata();
    if (metadata) await sendOverride();
  };

  cdp.on("message", (_event, method, params) => {
    if (method !== "Target.attachedToTarget") return;
    const { sessionId } = params as { sessionId: string };
    void overrideTarget(sessionId).finally(() =>
      cdp.sendCommand("Runtime.runIfWaitingForDebugger", {}, sessionId).catch(ignore),
    );
  });
  void overrideTarget();
}
