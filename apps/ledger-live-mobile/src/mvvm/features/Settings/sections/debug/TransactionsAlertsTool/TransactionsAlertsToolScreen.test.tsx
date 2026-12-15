import React from "react";
import { http, HttpResponse, server } from "@tests/server";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { TransactionsAlertsToolScreen } from "./TransactionsAlertsToolScreen";

const CHAINWATCH_URL = "https://chainwatch.test";
const NETWORKS = [
  { ledgerLiveId: "ethereum", chainwatchId: "eth", nbConfirmations: 2 },
  { ledgerLiveId: "solana", chainwatchId: "sol", nbConfirmations: 1 },
];

const renderScreen = (flag: { enabled: boolean } = { enabled: true }) =>
  render(<TransactionsAlertsToolScreen />, {
    overrideInitialState: withFlagOverrides({
      transactionsAlerts: {
        ...flag,
        params: { chainwatchBaseUrl: CHAINWATCH_URL, networks: NETWORKS },
      },
    }),
  });

describe("TransactionsAlertsToolScreen", () => {
  it("asks Chainwatch for every supported chain and shows what it registered", async () => {
    const requestedUrls: string[] = [];
    server.use(
      http.get(`${CHAINWATCH_URL}/:chain/account/:userId/`, ({ request, params }) => {
        requestedUrls.push(new URL(request.url).pathname);
        return params.chain === "eth"
          ? HttpResponse.json({
              suffixes: ["abc"],
              targets: [{ equipment: params.userId, type: "braze", id: 7 }],
              monitors: [{ confirmations: 2, type: "send", id: 3 }],
            })
          : HttpResponse.json({}, { status: 404 });
      }),
    );

    renderScreen();

    expect(screen.getByText("Feature Flag On")).toBeOnTheScreen();
    expect(screen.getByText(CHAINWATCH_URL)).toBeOnTheScreen();
    expect(await screen.findByText(/"suffixes"/)).toBeOnTheScreen();
    expect(screen.getByText("Nothing registered")).toBeOnTheScreen();
    expect(new Set(requestedUrls.map(url => url.split("/")[1]))).toEqual(new Set(["eth", "sol"]));
  });

  it("never shows the user id Chainwatch registers its targets under", async () => {
    let userId = "";
    server.use(
      http.get(`${CHAINWATCH_URL}/:chain/account/:userId/`, ({ params }) => {
        userId = String(params.userId);
        return HttpResponse.json({
          suffixes: [],
          targets: [{ equipment: params.userId, type: "braze", id: 7 }],
          monitors: [],
        });
      }),
    );

    renderScreen();

    expect(await screen.findAllByText(/\[redacted\]/)).not.toHaveLength(0);
    expect(userId).not.toBe("");
    expect(screen.queryByText(new RegExp(userId))).toBeNull();
  });

  it("warns when Chainwatch cannot be reached", async () => {
    server.use(
      http.get(`${CHAINWATCH_URL}/:chain/account/:userId/`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );

    renderScreen();

    expect(await screen.findByText("Unable to fetch Chainwatch accounts")).toBeOnTheScreen();
  });

  it("shows the flag off", () => {
    server.use(
      http.get(`${CHAINWATCH_URL}/:chain/account/:userId/`, () =>
        HttpResponse.json({}, { status: 404 }),
      ),
    );

    renderScreen({ enabled: false });

    expect(screen.getByText("Feature Flag Off")).toBeOnTheScreen();
  });
});
