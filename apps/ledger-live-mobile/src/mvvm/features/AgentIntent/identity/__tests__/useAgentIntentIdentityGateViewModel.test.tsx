import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import { useAgentIntentIdentityGateViewModel } from "../useAgentIntentIdentityGateViewModel";
import { useApp18IdentityStep } from "../useApp18IdentityStep";

jest.mock("../useApp18IdentityStep", () => ({ useApp18IdentityStep: jest.fn() }));

const restore = jest.fn<Promise<unknown>, []>();
const start = jest.fn();

function mockRestore(outcome: Promise<unknown>) {
  restore.mockReturnValue(outcome);
  jest
    .mocked(useApp18IdentityStep)
    .mockReturnValue({ restore, start } as unknown as ReturnType<typeof useApp18IdentityStep>);
}

function renderGate(isAuthEnabled = true) {
  return renderHook(() => useAgentIntentIdentityGateViewModel(), {
    overrideInitialState: withFlagOverrides({ lwmAgentIntentAuth: { enabled: isAuthEnabled } }),
  });
}

describe("useAgentIntentIdentityGateViewModel", () => {
  const initialMswEnabled = process.env.MSW_ENABLED;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.MSW_ENABLED = "false";
    mockRestore(Promise.resolve(undefined));
  });

  afterAll(() => {
    process.env.MSW_ENABLED = initialMswEnabled;
  });

  it("should let the screens through without restoring when the auth flag is off", () => {
    const { result } = renderGate(false);

    expect(result.current.status).toBe("open");
    expect(restore).not.toHaveBeenCalled();
  });

  it("should let the screens through without restoring when MSW is enabled", () => {
    process.env.MSW_ENABLED = "true";

    const { result } = renderGate();

    expect(result.current.status).toBe("open");
    expect(restore).not.toHaveBeenCalled();
  });

  it("should show a loader while it restores the identity, never asking the device", async () => {
    let finish: (value: unknown) => void = () => undefined;
    mockRestore(new Promise(resolve => (finish = resolve)));
    const { result } = renderGate();

    expect(result.current.status).toBe("loading");
    await act(async () => finish(undefined));

    expect(result.current.status).toBe("open");
    expect(restore).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
  });

  it("should open the screens when the wallet has no identity yet", async () => {
    const { result } = renderGate();

    await act(async () => undefined);

    expect(result.current.status).toBe("open");
  });

  it("should fail when the identity cannot be restored and restore again on retry", async () => {
    mockRestore(Promise.reject(new Error("backend unavailable")));
    const { result } = renderGate();
    await act(async () => undefined);

    expect(result.current.status).toBe("failed");
    mockRestore(Promise.resolve(undefined));
    await act(() => result.current.start());

    expect(result.current.status).toBe("open");
    expect(restore).toHaveBeenCalledTimes(2);
  });
});
