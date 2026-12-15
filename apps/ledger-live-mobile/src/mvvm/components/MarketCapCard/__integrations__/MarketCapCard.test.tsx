import React from "react";
import { render, screen, within } from "@tests/test-renderer";
import { server } from "@tests/server";
import { http, HttpResponse } from "msw";
import { MarketCapCard } from "../index";

const API_ENDPOINT = "https://countervalues.live.ledger.com/v3/markets/global";
const SPOT_SIMPLE_URL = "https://countervalues.live.ledger.com/v3/spot/simple";

// percentageChanges are ratios (0.1 => +10.00%).
const createMockResponse = (marketCap: number, dailyChangeRatio: number) => ({
  marketCap,
  percentageChanges: {
    "1d": dailyChangeRatio,
    "1w": 0,
    "1m": 0,
    "6m": 0,
    "1y": 0,
  },
});

describe("MarketCapCard Integration", () => {
  afterEach(() => {
    server.resetHandlers();
  });

  it("should render total market cap and 24h variation", async () => {
    server.use(
      http.get(API_ENDPOINT, () => HttpResponse.json(createMockResponse(3_000_000_000_000, 0.1))),
    );

    render(<MarketCapCard width={276} />);

    const card = within(await screen.findByTestId("market-cap-card"));
    expect(card.getByText("Total market cap")).toBeVisible();
    expect(card.getByText(/3.*T/i)).toBeVisible();
    expect(card.getByText("10.00%")).toBeVisible();
  });

  it("should rescale the USD global market cap into a crypto countervalue", async () => {
    server.use(
      http.get(API_ENDPOINT, () => HttpResponse.json(createMockResponse(3_000_000_000_000, 0.1))),
      http.get(SPOT_SIMPLE_URL, () => HttpResponse.json({ USD: 0.00001 })),
    );

    render(<MarketCapCard width={276} />, {
      overrideInitialState: state => ({
        ...state,
        settings: state.settings,
        settingsCurrency: { counterValue: "BTC" },
      }),
    });

    const card = within(await screen.findByTestId("market-cap-card"));
    expect(card.getByText(/₿30.*M/i)).toBeVisible();
  });

  it("should open definition drawer when card is pressed", async () => {
    server.use(
      http.get(API_ENDPOINT, () => HttpResponse.json(createMockResponse(3_000_000_000_000, 0.1))),
    );

    const { user } = render(<MarketCapCard width={276} />);

    await user.press(await screen.findByTestId("market-cap-card"));

    expect(
      screen.getByText(
        "The total market cap represents the market capitalization of all cryptocurrencies combined.",
      ),
    ).toBeVisible();
  });

  it("should render an isolated error placeholder when market data fails", async () => {
    server.use(http.get(API_ENDPOINT, () => new HttpResponse(null, { status: 500 })));

    render(<MarketCapCard width={276} />);

    expect(await screen.findByTestId("market-cap-card-error")).toBeVisible();
    expect(screen.getByTestId("market-cap-card-error-icon")).toBeVisible();
    expect(screen.getByText("Total market cap")).toBeVisible();
    expect(screen.getByText("Connection failed")).toBeVisible();
  });
});
