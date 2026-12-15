import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { importState } from "@shared/feature-flags";
import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";
import { act, renderHook, waitFor, withFlagOverrides } from "@tests/test-renderer";
import {
  createKeyRingClient,
  KeyRingMemberSchema,
  KeyRingStreamRefSchema,
  type KeyRingStream,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { useGetMembers } from "./useGetMembers";

jest.mock("@features/platform-key-ring", () => ({
  ...jest.requireActual("@features/platform-key-ring"),
  createKeyRingClient: jest.fn(),
}));
jest.mock("./useInstanceName", () => ({ useInstanceName: () => "Mobile instance" }));
jest.mock("./useLifeCycle", () => ({ useLifeCycle: () => ({ handleError: jest.fn() }) }));

const PRODUCTION = getWalletSyncEnvironmentParams("PROD");
const STAGING = getWalletSyncEnvironmentParams("STAGING");
const MEMBERS = KeyRingMemberSchema.array().parse([{ id: "currentInstance", name: "iPhone" }]);
const STREAM: KeyRingStream = {
  ref: KeyRingStreamRefSchema.parse({ treeId: "rootId", streamPath: "m/0'/16'/0'" }),
  withAuth: jest.fn(),
  encrypt: jest.fn(),
  decrypt: jest.fn(),
};

function QueryClientWrapper({ children }: { children?: React.ReactNode }) {
  const [queryClient] = React.useState(() => new QueryClient());
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe("useGetMembers", () => {
  const listMembersByBaseUrl = new Map<string, jest.Mock>();

  beforeEach(() => {
    listMembersByBaseUrl.clear();
    jest.mocked(createKeyRingClient).mockImplementation(({ apiBaseUrl }) => {
      const listMembers = jest.fn(async () => MEMBERS);
      listMembersByBaseUrl.set(apiBaseUrl, listMembers);
      return fakeKeyRingClient({ listMembers, getStream: () => STREAM });
    });
  });

  it("should fetch the members again from the new backend when the flag's environment changes", async () => {
    const { result, store } = renderHook(() => useGetMembers(), {
      innerWrapper: QueryClientWrapper,
      overrideInitialState: withFlagOverrides(
        {
          llmWalletSync: {
            enabled: true,
            params: { environment: "PROD", watchConfig: {}, learnMoreLink: "" },
          },
        },
        state => ({
          ...state,
          trustchain: {
            ...state.trustchain,
            trustchain: {
              rootId: KeyRingTreeIdSchema.parse("rootId"),
              applicationPath: "m/0'/16'/0'",
              walletSyncEncryptionKey: "walletSyncEncryptionKey",
            },
            memberCredentials: { privatekey: "privatekey", pubkey: "pubkey" },
          },
        }),
      ),
    });

    await waitFor(() => expect(result.current.data).toEqual(MEMBERS));
    expect(listMembersByBaseUrl.get(PRODUCTION.trustchainApiBaseUrl)).toHaveBeenCalledTimes(1);

    act(() => {
      const featureFlags = store.getState().featureFlags;
      const walletSync = featureFlags.resolved.llmWalletSync;
      const params = { environment: "STAGING" as const, watchConfig: {}, learnMoreLink: "" };
      store.dispatch(
        importState({
          ...featureFlags,
          resolved: { ...featureFlags.resolved, llmWalletSync: { ...walletSync, params } },
        }),
      );
    });

    await waitFor(() =>
      expect(listMembersByBaseUrl.get(STAGING.trustchainApiBaseUrl)).toHaveBeenCalledTimes(1),
    );
    expect(listMembersByBaseUrl.get(PRODUCTION.trustchainApiBaseUrl)).toHaveBeenCalledTimes(1);
  });
});
