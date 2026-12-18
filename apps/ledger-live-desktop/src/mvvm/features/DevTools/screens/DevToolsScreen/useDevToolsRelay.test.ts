import { renderHook } from "tests/testSetup";
import { useStore } from "LLD/hooks/redux";
import { startDevToolsRelay } from "./startDevToolsRelay";
import { useDevToolsRelay } from "./useDevToolsRelay";

type OpenableProtocol = { onOpen?: (transport: { send: jest.Mock }) => void };

const mockProtocols: OpenableProtocol[] = [];
const mockOptions: {
  platform?: string;
  version?: string;
  reconnection?: { maxAttempts?: number };
}[] = [];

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

function setDevBuild(isDev: boolean) {
  Reflect.set(globalThis, "__DEV__", isDev);
}

// The relay is a module singleton: the non-dev case runs first, before any relay exists.
describe("useDevToolsRelay", () => {
  afterEach(() => setDevBuild(false));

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
    expect(snapshot).not.toHaveProperty("agentIntentIdentity");
  });

  it("should name the host with its platform and version", () => {
    expect(mockOptions[0]).toMatchObject({ platform: "desktop", version: "2.0.0" });
  });

  it("should keep looking for a relay started after the app", () => {
    expect(mockOptions[0]?.reconnection?.maxAttempts).toBe(Number.POSITIVE_INFINITY);
  });

  it("should give the screen the relay started at boot", () => {
    setDevBuild(true);

    const { result } = renderHook(() => ({
      atBoot: startDevToolsRelay(useStore()),
      onScreen: useDevToolsRelay(),
    }));

    expect(result.current.onScreen?.wire).toBe(result.current.atBoot);
    expect(mockProtocols).toHaveLength(1);
  });
});
