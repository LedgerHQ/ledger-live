import React from "react";
import { http, HttpResponse } from "msw";
import { firstValueFrom, tap, toArray } from "rxjs";
import {
  importAgentIntentIdentity,
  selectAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockAgentProfileRecord } from "@domain/entity-agent-intent/schema.mock";
import {
  agentIntentEnvironmentOfSession,
  selectAgentIntentAuthIdentity,
} from "@features/platform-agent-intent";
import type { AddMemberIntent } from "@features/platform-intent-wallet-sync";
import {
  TrustchainResultType,
  type MemberCredentials,
  type Trustchain,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { act, render, screen, waitFor } from "@tests/test-renderer";
import { server } from "@tests/server";
import type { State } from "~/reducers/types";
import { appConfigSession } from "~/setup";
import { AGENT_INTENT_MOCK_BFF_URL } from "../agentIntentBffUrl";
import { AgentIntentNavigator } from "../Navigator";
import { App18IdentityStepHost } from "../identity/App18IdentityStepHost";
import {
  buildDeviceConnection,
  EXTRACTED_CONTEXT,
} from "../../WalletSync/deviceIntents/__tests__/ledgerSyncIntentTestKit";
import { LedgerSyncDeviceIntentExecutorLWM } from "../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM";

const ENVIRONMENT = agentIntentEnvironmentOfSession(appConfigSession);

const mockLedger = {
  rootId: "",
  credentials: [] as MemberCredentials[],
  identityLoaded: Promise.resolve(),
};

const listAgents = jest.fn<Promise<Response> | Response, []>();

const listAgentsOfLedger = () =>
  HttpResponse.json(
    mockLedger.rootId === "ledger-with-agents"
      ? [
          mockAgentProfileRecord({
            profile: { name: "Agent from the web", description: "d", source: "openclaw" },
          }),
        ]
      : [],
  );

function deferred() {
  let resolve = () => {};
  const promise = new Promise<void>(done => {
    resolve = done;
  });
  return { promise, resolve };
}

const trustchainOf = (rootId: string): Trustchain => ({
  rootId,
  applicationPath: "m/0'/18'/0'",
  walletSyncEncryptionKey: "key",
});

jest.mock("@ledgerhq/ledger-key-ring-protocol/index", () => ({
  ...jest.requireActual("@ledgerhq/ledger-key-ring-protocol/index"),
  getSdk: () => ({
    initMemberCredentials: async () => {
      const credentials = {
        pubkey: `02${String(mockLedger.credentials.length + 1).repeat(64)}`,
        privatekey: "1".repeat(64),
      };
      mockLedger.credentials.push(credentials);
      return credentials;
    },
    restoreTrustchain: async (trustchain: Trustchain) => trustchain,
    getApplicationStream: async (_: Trustchain, { pubkey }: MemberCredentials) => {
      await mockLedger.identityLoaded;
      return {
        path: "m/0'/18'/0'",
        closed: false,
        members: [{ id: pubkey, name: "instance", permissions: 0x03 }],
      };
    },
    getOrCreateTrustchain: async () => ({
      type: TrustchainResultType.created,
      trustchain: trustchainOf(mockLedger.rootId),
    }),
  }),
}));

// MSW lifts the identity requirement of the app, which these tests are about.
jest.mock("../identity/selectCanUseAgentIntentApi", () => ({
  selectCanUseAgentIntentApi: (state: State) =>
    selectAgentIntentAuthIdentity(state, agentIntentEnvironmentOfSession(appConfigSession)) !==
    undefined,
}));

jest.mock("~/db", () => ({
  ...jest.requireActual("~/db"),
  saveAgentIntentIdentity: jest.fn(() => Promise.resolve()),
}));

jest.mock("../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM", () => ({
  LedgerSyncDeviceIntentExecutorLWM: jest.fn(() => null),
}));

const executor = () => {
  const props = jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mock.calls.at(-1)?.[0];
  if (!props) throw new Error("No device step is open");
  return { ...props, intent: props.intent as unknown as AddMemberIntent };
};

async function confirmOn(rootId: string) {
  mockLedger.rootId = rootId;
  const { intent } = executor();
  await act(async () => {
    await firstValueFrom(
      intent
        .job({
          deviceConnectionResult: buildDeviceConnection("session-1"),
          deviceExtractedContext: EXTRACTED_CONTEXT,
          input: intent.input,
          onResult: result => intent.onResult?.(result),
        })
        .pipe(
          tap(jobState => intent.onJobStateChanged?.(jobState)),
          toArray(),
        ),
    );
  });
}

async function openLandingPage() {
  const rendered = render(
    <>
      <AgentIntentNavigator />
      <App18IdentityStepHost />
    </>,
  );
  await act(async () => {
    rendered.store.dispatch(importAgentIntentIdentity(undefined));
  });
  await screen.findByText("Use your agents in Ledger Wallet");
  const storedRootId = () =>
    selectAgentIntentIdentityRecord(rendered.store.getState(), ENVIRONMENT)?.trustchain?.rootId;
  const connectDevice = async () => {
    await rendered.user.press(await screen.findByText("Already have agents? Connect your Ledger"));
    await rendered.user.press(await screen.findByText("Connect device"));
    await waitFor(() => expect(LedgerSyncDeviceIntentExecutorLWM).toHaveBeenCalled());
  };
  const tryAnotherLedger = async (rootId: string) => {
    jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mockClear();
    await rendered.user.press(await screen.findByText("Try another Ledger"));
    await waitFor(() => expect(LedgerSyncDeviceIntentExecutorLWM).toHaveBeenCalled());
    await confirmOn(rootId);
  };
  return { ...rendered, storedRootId, connectDevice, tryAnotherLedger };
}

describe("Agent Intent existing agents", () => {
  const initialMswEnabled = process.env.MSW_ENABLED;

  beforeEach(() => {
    process.env.MSW_ENABLED = "true";
    mockLedger.rootId = "";
    mockLedger.credentials = [];
    mockLedger.identityLoaded = Promise.resolve();
    listAgents.mockReset().mockImplementation(listAgentsOfLedger);
    jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mockClear();
    server.use(http.get(`${AGENT_INTENT_MOCK_BFF_URL}/v1/agent-profiles`, () => listAgents()));
  });

  afterAll(() => {
    process.env.MSW_ENABLED = initialMswEnabled;
  });

  it("should list the agents registered on the web once their Ledger is connected", async () => {
    const { connectDevice, storedRootId } = await openLandingPage();

    await connectDevice();
    await confirmOn("ledger-with-agents");

    expect(await screen.findByText("Agent from the web")).toBeVisible();
    expect(storedRootId()).toBe("ledger-with-agents");
    expect(screen.queryByText("No agents found")).toBeNull();
  });

  it("should list the agents of a second Ledger, with new credentials, when the first has none", async () => {
    const { connectDevice, storedRootId, tryAnotherLedger } = await openLandingPage();
    await connectDevice();
    await confirmOn("ledger-without-agents");
    expect(await screen.findByText("No agents found")).toBeVisible();
    expect(storedRootId()).toBe("ledger-without-agents");

    await tryAnotherLedger("ledger-with-agents");

    expect(await screen.findByText("Agent from the web")).toBeVisible();
    expect(storedRootId()).toBe("ledger-with-agents");
    expect(new Set(mockLedger.credentials.map(({ pubkey }) => pubkey)).size).toBe(2);
  });

  it("should show the loading page until the agents of the second Ledger are read", async () => {
    const { connectDevice, tryAnotherLedger } = await openLandingPage();
    await connectDevice();
    await confirmOn("ledger-without-agents");
    await screen.findByText("No agents found");
    const answered = deferred();
    listAgents.mockImplementation(() => answered.promise.then(listAgentsOfLedger));

    await tryAnotherLedger("ledger-with-agents");

    expect(await screen.findByTestId("agent-intent-loading")).toBeVisible();
    expect(screen.queryByText("No agents found")).toBeNull();
    answered.resolve();
    expect(await screen.findByText("Agent from the web")).toBeVisible();
  });

  it("should offer to try again when the agents of the second Ledger cannot be read", async () => {
    const { connectDevice, tryAnotherLedger } = await openLandingPage();
    await connectDevice();
    await confirmOn("ledger-without-agents");
    await screen.findByText("No agents found");
    listAgents.mockImplementation(() => HttpResponse.json({}, { status: 500 }));

    await tryAnotherLedger("ledger-with-agents");

    expect(await screen.findByText("Try again")).toBeVisible();
    expect(screen.queryByText("No agents found")).toBeNull();
  });

  it("should show the loading page while the wallet loads the identity the Ledger confirmed", async () => {
    const { connectDevice, storedRootId } = await openLandingPage();
    const identityLoaded = deferred();
    mockLedger.identityLoaded = identityLoaded.promise;
    await connectDevice();

    await confirmOn("ledger-with-agents");

    expect(screen.getByTestId("agent-intent-loading")).toBeVisible();
    expect(storedRootId()).toBeUndefined();
    identityLoaded.resolve();
    expect(await screen.findByText("Agent from the web")).toBeVisible();
  });

  it("should come back to the landing page when the user leaves the device step", async () => {
    const { connectDevice, storedRootId } = await openLandingPage();
    await connectDevice();

    await act(async () => executor().onUserCancel(null));

    expect(screen.getByText("Use your agents in Ledger Wallet")).toBeVisible();
    expect(screen.queryByText("No agents found")).toBeNull();
    expect(storedRootId()).toBeUndefined();
  });
});
