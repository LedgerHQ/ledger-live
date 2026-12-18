import { renderHook } from "@tests/test-renderer";
import { AGENT_INTENT_IDENTITY_KEY } from "@domain/entity-agent-intent-identity";
import { useDevToolsRelay } from "./useDevToolsRelay";

type OpenableProtocol = { onOpen?: (transport: { send: jest.Mock }) => void };

const mockProtocols: OpenableProtocol[] = [];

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
    buildTransport: (_options: unknown, protocol: OpenableProtocol) => {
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
});
