import { renderHook } from "@tests/test-renderer";
import { AGENT_INTENT_IDENTITY_KEY } from "@domain/entity-agent-intent-identity";
import { Platform } from "react-native";
import { store } from "~/state-manager/configureStore";
import { log } from "@ledgerhq/logs";
import logReport from "~/log-report";
import { startDevToolsRelay } from "./startDevToolsRelay";
import { useDevToolsRelay } from "./useDevToolsRelay";

type OpenableProtocol = {
  onOpen?: (transport: { send: jest.Mock }) => void;
  onClose?: () => void;
  onReceive?: (kind: string, payload: unknown, env: object) => void;
};

const mockProtocols: OpenableProtocol[] = [];
const mockOptions: {
  platform?: string;
  version?: string;
  reconnection?: { maxAttempts?: number };
}[] = [];

jest.mock("~/state-manager/configureStore", () => {
  const entity = jest.requireActual("@domain/entity-agent-intent-identity");
  const mocks = jest.requireActual("@domain/entity-agent-intent-identity/slice.mock");
  const state = {
    settings: {},
    [entity.AGENT_INTENT_IDENTITY_KEY]: mocks.mockAgentIntentIdentityState(),
  };
  return { store: { getState: () => state, dispatch: jest.fn() } };
});

jest.mock("@devtools/wire", () => {
  const wireState = { hubUrl: "ws://127.0.0.1:9090", role: "host" };
  return {
    ...jest.requireActual("@devtools/wire"),
    buildTransport: (
      options: { platform?: string; version?: string },
      protocol: OpenableProtocol,
    ) => {
      mockOptions.push(options);
      mockProtocols.push(protocol);
      return {
        transport: {},
        subscribe: () => () => {},
        getState: () => wireState,
        setHubUrl: jest.fn(),
      };
    },
  };
});

const jestDefaultIsDev = __DEV__;

function setDevBuild(isDev: boolean) {
  Reflect.set(globalThis, "__DEV__", isDev);
}

// The relay is a module singleton: the non-dev case runs first, before any relay exists.
describe("useDevToolsRelay", () => {
  afterEach(() => setDevBuild(jestDefaultIsDev));

  it("should open no relay outside a dev build", () => {
    setDevBuild(false);

    const { result } = renderHook(() => useDevToolsRelay());

    expect(result.current).toBeUndefined();
    expect(mockProtocols).toHaveLength(0);
  });

  it("should send a snapshot without the Agent Intent identity in a dev build", () => {
    setDevBuild(true);

    const { result } = renderHook(() => useDevToolsRelay());
    const send = jest.fn();
    mockProtocols[0]?.onOpen?.({ send });

    expect(result.current?.wireState.hubUrl).toBe("ws://127.0.0.1:9090");
    expect(send).toHaveBeenCalledTimes(1);
    const [kind, snapshot] = send.mock.calls[0] ?? [];
    expect(kind).toBe("snapshot");
    expect(snapshot).toHaveProperty("settings");
    expect(snapshot).not.toHaveProperty(AGENT_INTENT_IDENTITY_KEY);
  });

  it("should stream the logs of the app only between a subscription and its end", () => {
    jest.useFakeTimers();
    logReport.logReportInit();
    const send = jest.fn();
    const sentLogs = () => JSON.stringify(send.mock.calls.filter(([kind]) => kind !== "snapshot"));
    const write = (message: string) => {
      log("relay-test", message);
      jest.advanceTimersByTime(1_000);
    };
    const [protocol] = mockProtocols;
    protocol?.onOpen?.({ send });

    write("before the subscription");
    expect(sentLogs()).toBe("[]");

    protocol?.onReceive?.("LogsMessages:subscribe", { subscriptionId: "tool" }, {});
    write("while subscribed");
    expect(sentLogs()).toContain("before the subscription");
    expect(sentLogs()).toContain("while subscribed");

    protocol?.onReceive?.("LogsMessages:unsubscribe", { subscriptionId: "tool" }, {});
    write("after the subscription");
    expect(sentLogs()).not.toContain("after the subscription");

    protocol?.onClose?.();
    jest.useRealTimers();
  });

  it("should name the host with its platform", () => {
    expect(mockOptions[0]).toMatchObject({ platform: Platform.OS });
  });

  it("should keep looking for a relay started after the app", () => {
    expect(mockOptions[0]?.reconnection?.maxAttempts).toBe(Number.POSITIVE_INFINITY);
  });

  it("should give the screen the relay started at boot", () => {
    setDevBuild(true);

    const atBoot = startDevToolsRelay(store);
    const { result } = renderHook(() => useDevToolsRelay());

    expect(result.current?.wire).toBe(atBoot);
    expect(mockProtocols).toHaveLength(1);
  });
});
