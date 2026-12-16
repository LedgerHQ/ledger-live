import {
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import { agentIntentEnvironmentOfSession } from "@features/platform-agent-intent";
import { setOverride } from "@shared/feature-flags";
import { act, renderHook } from "@tests/test-renderer";
import { useSelector } from "~/context/hooks";
import { appConfigSession } from "~/setup";
import { selectCanUseAgentIntentApi } from "./selectCanUseAgentIntentApi";

function renderCanUseApi({ isAuthEnabled }: Readonly<{ isAuthEnabled: boolean }>) {
  const rendered = renderHook(() => useSelector(selectCanUseAgentIntentApi));
  act(() => {
    rendered.store.dispatch(
      setOverride({ key: "lwmAgentIntentAuth", value: { enabled: isAuthEnabled } }),
    );
    rendered.store.dispatch(importAgentIntentIdentity(undefined));
  });
  return rendered;
}

describe("selectCanUseAgentIntentApi", () => {
  const initialMswEnabled = process.env.MSW_ENABLED;

  beforeEach(() => {
    process.env.MSW_ENABLED = "false";
  });

  afterAll(() => {
    process.env.MSW_ENABLED = initialMswEnabled;
  });

  it("should not use the API before the wallet has an Agent Intent identity", () => {
    const { result } = renderCanUseApi({ isAuthEnabled: true });

    expect(result.current).toBe(false);
  });

  it("should use the API once the wallet has an Agent Intent identity", () => {
    const { result, store } = renderCanUseApi({ isAuthEnabled: true });

    act(() => {
      store.dispatch(
        setAgentIntentIdentityRecord({
          environment: agentIntentEnvironmentOfSession(appConfigSession),
          record: mockAgentIntentIdentityRecord(),
        }),
      );
    });

    expect(result.current).toBe(true);
  });

  it("should use the API without an identity when it needs no sign-in", () => {
    const { result } = renderCanUseApi({ isAuthEnabled: false });

    expect(result.current).toBe(true);
  });

  it("should use the mocked API without an identity", () => {
    process.env.MSW_ENABLED = "true";
    const { result } = renderCanUseApi({ isAuthEnabled: true });

    expect(result.current).toBe(true);
  });
});
