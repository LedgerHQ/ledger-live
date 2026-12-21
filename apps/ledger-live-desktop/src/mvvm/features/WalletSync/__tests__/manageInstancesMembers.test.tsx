import React from "react";
import { act, render, screen, useComponentFakeTimers } from "tests/testSetup";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import {
  KeyRingMemberSchema,
  KeyRingServiceStatusSchema,
  type KeyRingClient,
} from "@features/platform-key-ring";
import { WalletSyncTestApp, INSTANCES, walletSyncActivatedState } from "./shared";

const Mocks = {
  listMembers: jest.fn<ReturnType<KeyRingClient["listMembers"]>, []>(),
  serviceStatus: jest.fn<ReturnType<KeyRingClient["serviceStatus"]>, []>(),
};

jest.mock("../hooks/useKeyRingClient", () => {
  const { fakeKeyRingClient } = jest.requireActual("@features/platform-key-ring/testing");
  const { KeyRingTreeIdSchema } = jest.requireActual("@domain/entity-key-ring");
  const stream = {
    ref: { treeId: KeyRingTreeIdSchema.parse("tree"), streamPath: "m/0'/16'/0'" },
    withAuth: jest.fn(),
    encrypt: jest.fn(),
    decrypt: jest.fn(),
  };
  // The members are fetched for a stream only.
  const client = fakeKeyRingClient({
    listMembers: () => Mocks.listMembers(),
    serviceStatus: () => Mocks.serviceStatus(),
    getStream: () => stream,
  });
  return { useKeyRingClient: () => client };
});

const KEY_RING_STATE = mockKeyRingState();
const MALFORMED_MEMBER = KeyRingMemberSchema.safeParse({ id: "x", name: 42 }).error;
// React Query retries a failed query 3 times, after 1, 2 and 4 seconds.
const STATUS_RETRY_BACKOFF_MS = 8000;

async function openManage(userEventOptions?: { advanceTimers: (delay: number) => void }) {
  const rendered = render(<WalletSyncTestApp />, {
    initialState: { walletSync: walletSyncActivatedState, trustchain: KEY_RING_STATE },
    userEventOptions,
  });
  await rendered.user.click(screen.getByRole("button", { name: "Manage" }));
  return rendered;
}

describe("Manage instances, through the members hook", () => {
  afterEach(() => jest.useRealTimers());

  beforeEach(() => {
    jest.clearAllMocks();
    Mocks.serviceStatus.mockResolvedValue({ name: "trustchain-backend-service", version: "1.7.2" });
  });

  it("should list every member the key ring returns", async () => {
    Mocks.listMembers.mockResolvedValue(INSTANCES);
    const { user } = await openManage();

    expect(await screen.findByText("2 Ledger Wallet apps synched")).toBeDefined();
    await user.click(screen.getByTestId("walletSync-manage-instances"));

    expect(await screen.findByText("Ledger Wallet is synched across")).toBeDefined();
    for (const { name } of INSTANCES) {
      expect(screen.getByTestId(`walletSync-manage-instance-${name}`)).toBeDefined();
    }
  });

  it("should show the failure and keep the instances closed when the members list is rejected", async () => {
    Mocks.listMembers.mockRejectedValue(MALFORMED_MEMBER);
    const { user, store } = await openManage();

    expect(await screen.findByText(/expected string/)).toBeDefined();
    await user.click(screen.getByTestId("walletSync-manage-instances"));

    expect(screen.queryByText("Ledger Wallet is synched across")).toBeNull();
    expect(screen.queryByTestId(/walletSync-manage-instance-/)).toBeNull();
    expect(store.getState().trustchain).toEqual(KEY_RING_STATE);
  });

  it("should show Ledger Sync as down once the status query gave up on an unexpected shape", async () => {
    useComponentFakeTimers();
    Mocks.listMembers.mockResolvedValue(INSTANCES);
    Mocks.serviceStatus.mockRejectedValue(
      KeyRingServiceStatusSchema.safeParse({ name: "trustchain-backend-service" }).error,
    );
    await openManage({ advanceTimers: jest.advanceTimersByTime });
    await act(() => jest.advanceTimersByTimeAsync(STATUS_RETRY_BACKOFF_MS));

    expect(
      screen.getByText(/Ledger Sync is temporarily unavailable due to some technical issues/),
    ).toBeDefined();
    expect(Mocks.serviceStatus).toHaveBeenCalledTimes(4);
  });
});
