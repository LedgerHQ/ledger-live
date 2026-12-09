import { settingsPrivacyInitialState } from "@features/platform-settings-privacy";
import React from "react";

import { render, screen } from "tests/testSetup";
import PortfolioContentCards from "../components/PortfolioContentCards";
import { BottomCarouselContentCards } from "../components/BottomCarouselContentCards";
import { ClassicCard, logCardDismissal, logContentCardClick } from "@braze/web-sdk";
import { track } from "@shared/analytics";
import { ContentCardEvent } from "@ledgerhq/live-common/braze/contentCardExtras";
import { LocationContentCard } from "~/types/dynamicContent";
import { CONTENT_BANNER_ACTION_CARD_CLOSE_LABEL } from "../components/ContentBannerActionCard/types";
import { BRAZE_PLACEMENT_GRID_CLASS_NAME } from "../utils/brazePlacementLayout";

let mockShouldDisplayBrazePlacement = false;

jest.mock("@features/platform-feature-flags", () => {
  const actual = jest.requireActual("@features/platform-feature-flags");
  return {
    ...actual,
    useWalletFeaturesConfig: (platform: "desktop" | "mobile") => {
      const config = actual.useWalletFeaturesConfig(platform);
      return { ...config, shouldDisplayBrazePlacement: mockShouldDisplayBrazePlacement };
    },
  };
});

const brazeExtrasById: Record<string, { canvas_name: string; canvas_step_name: string }> = {
  "0": {
    canvas_name: "Portfolio Canvas",
    canvas_step_name: "Portfolio Step",
  },
  "1": {
    canvas_name: "Portfolio Canvas 2",
    canvas_step_name: "Portfolio Step 2",
  },
};

const Cards = [
  {
    id: "0",
    title: "Foo",
    description: "Lorem ipsum dolor sit amet.",
    cta: "Click me",
    tag: "New",
    path: "ledger-live://deep-link",
    location: LocationContentCard.Portfolio,
  },
  {
    id: "1",
    title: "Bar",
    description: "Consectetur adipiscing elit.",
    path: "ledger-live://deep-link",
    location: LocationContentCard.Portfolio,
  },
];

/** Eligible for Lumen grid: `image_background` and/or `icon` (not legacy `image` alone). */
const CardsForBrazeGrid = [
  {
    id: "0",
    title: "Foo",
    description: "Lorem ipsum dolor sit amet.",
    cta: "Click me",
    tag: "New",
    path: "ledger-live://deep-link",
    location: LocationContentCard.Portfolio,
    image_background: "https://example.com/bg.png",
  },
  {
    id: "1",
    title: "Bar",
    description: "Consectetur adipiscing elit.",
    path: "ledger-live://deep-link",
    location: LocationContentCard.Portfolio,
    icon: "Settings",
  },
];

const BottomCards = [
  {
    id: "2",
    title: "Foo",
    description: "Lorem ipsum dolor sit amet.",
    cta: "Click me",
    tag: "New",
    path: "ledger-live://deep-link",
    location: LocationContentCard.BottomPortfolio,
  },
  {
    id: "3",
    title: "Bar",
    description: "Consectetur adipiscing elit.",
    path: "ledger-live://deep-link",
    location: LocationContentCard.BottomPortfolio,
  },
];

jest.mock("@braze/web-sdk", () => {
  class ClassicCard {
    id: string;
    extras: Record<string, unknown>;
    url?: string;

    constructor(id: string, extras: Record<string, unknown>) {
      this.id = id;
      this.extras = extras;
    }
  }

  return {
    ClassicCard,
    getCachedContentCards: jest.fn(),
    logCardDismissal: jest.fn(),
    logContentCardClick: jest.fn(),
  };
});

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

function asClassicBrazeCard(
  card: (typeof Cards)[number] | (typeof BottomCards)[number] | (typeof CardsForBrazeGrid)[number],
) {
  const { id, ...rest } = card;
  const extras = { ...brazeExtrasById[id], ...rest };
  return Object.assign(Object.create(ClassicCard.prototype), { id, extras });
}

const desktopCardsForTopCarousel = Cards.map(asClassicBrazeCard);
const desktopCardsForBrazeGrid = CardsForBrazeGrid.map(asClassicBrazeCard);
const desktopCardsWithBottomPlacements = [...Cards, ...BottomCards].map(asClassicBrazeCard);

beforeEach(() => {
  jest.clearAllMocks();
  mockShouldDisplayBrazePlacement = false;
});

describe("PortfolioContentCards", () => {
  test("render slides", async () => {
    const { user } = render(<PortfolioContentCards />, {
      initialState: {
        dynamicContent: { desktopCards: desktopCardsForTopCarousel, portfolioCards: Cards },
        settingsPrivacy: {
          ...settingsPrivacyInitialState,
          analytics: true,
          personalizedRecommendations: true,
          consent: { consentDate: new Date().toISOString(), privacyPolicyVersion: 1 },
        },
      },
    });

    // I'm not sure how to properly test logContentCardImpressions and track(ContentCardEvent.Impression)
    // because IntersectionObserver is not available in JSDOM and mocking it would defeat the purpose IMO.

    const title0 = await screen.findByText("Foo");
    const description0 = screen.getByText("Lorem ipsum dolor sit amet.");
    const cta0 = screen.getByText("Click me");
    const tag0 = screen.getByText("New");
    const title1 = screen.getByText("Bar");
    const description1 = screen.getByText("Consectetur adipiscing elit.");

    // Due to the styling not being applied in the test all slides are visible from the start.
    expect(title0).toBeVisible();
    expect(description0).toBeVisible();
    expect(cta0).toBeVisible();
    expect(tag0).toBeVisible();
    expect(title1).toBeVisible();
    expect(description1).toBeVisible();

    // Test next and prev buttons
    expect(track).not.toHaveBeenCalledWith("contentcard_slide", {
      button: "prev",
      page: "Portfolio",
      type: "portfolio_carousel",
    });
    expect(track).not.toHaveBeenCalledWith("contentcard_slide", {
      button: "next",
      page: "Portfolio",
      type: "portfolio_carousel",
    });

    await user.click(screen.getByTestId("carousel-arrow-next"));
    expect(track).toHaveBeenCalledWith("contentcards_slide", {
      button: "next",
      page: "Portfolio",
      type: "carousel_portfolio",
    });
    await user.click(screen.getByTestId("carousel-arrow-prev"));
    expect(track).toHaveBeenCalledWith("contentcards_slide", {
      button: "prev",
      page: "Portfolio",
      type: "carousel_portfolio",
    });

    // Test dismiss button
    expect(logCardDismissal).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalledWith(ContentCardEvent.Dismissed, expect.any(Object));
    await user.click(screen.getAllByTestId("portfolio-card-close-button")[1]);
    expect(logCardDismissal).toHaveBeenCalledWith(
      expect.objectContaining({
        id: Cards[1].id,
        extras: expect.objectContaining(brazeExtrasById[Cards[1].id]),
      }),
    );
    expect(track).toHaveBeenCalledWith(
      ContentCardEvent.Dismissed,
      expect.objectContaining({
        canvas_name: "Portfolio Canvas 2",
        canvas_step_name: "Portfolio Step 2",
        card: "1",
        page: "Portfolio",
        type: "portfolio_carousel",
        location: LocationContentCard.Portfolio,
      }),
    );
    expect(title1).not.toBeInTheDocument();
    expect(description1).not.toBeInTheDocument();

    // Test click button
    expect(logContentCardClick).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalledWith(ContentCardEvent.Clicked, expect.any(Object));
    await user.click(cta0);
    expect(logContentCardClick).toHaveBeenCalledTimes(1);
    expect(logContentCardClick).toHaveBeenCalledWith(
      expect.objectContaining({
        id: Cards[0].id,
        extras: expect.objectContaining(brazeExtrasById[Cards[0].id]),
        url: Cards[0].id,
      }),
    );
    expect(track).toHaveBeenCalledWith(
      ContentCardEvent.Clicked,
      expect.objectContaining({
        canvas_name: "Portfolio Canvas",
        canvas_step_name: "Portfolio Step",
        contentcard: "Foo",
        link: "ledger-live://deep-link",
        campaign: "0",
        page: "Portfolio",
        type: "portfolio_carousel",
        location: LocationContentCard.Portfolio,
      }),
    );
  });

  test("renders Braze placement grid with ContentBanner when brazePlacement flag is on", async () => {
    mockShouldDisplayBrazePlacement = true;

    const { user } = render(<PortfolioContentCards />, {
      initialState: {
        dynamicContent: {
          desktopCards: desktopCardsForBrazeGrid,
          portfolioCards: CardsForBrazeGrid,
        },
        settingsPrivacy: {
          ...settingsPrivacyInitialState,
          analytics: true,
          personalizedRecommendations: true,
          consent: { consentDate: new Date().toISOString(), privacyPolicyVersion: 1 },
        },
      },
    });

    const title0 = await screen.findByText("Foo");
    const title1 = screen.getByText("Bar");
    expect(title0).toBeVisible();
    expect(title1).toBeVisible();
    expect(screen.queryByTestId("carousel-arrow-next")).not.toBeInTheDocument();

    expect(logCardDismissal).not.toHaveBeenCalled();
    const closeButtons = screen.getAllByRole("button", {
      name: CONTENT_BANNER_ACTION_CARD_CLOSE_LABEL,
    });
    await user.click(closeButtons[1]);
    expect(logCardDismissal).toHaveBeenCalledWith(
      expect.objectContaining({
        id: CardsForBrazeGrid[1].id,
        extras: expect.objectContaining(brazeExtrasById[CardsForBrazeGrid[1].id]),
      }),
    );
    expect(title1).not.toBeInTheDocument();

    expect(logContentCardClick).not.toHaveBeenCalled();
    await user.click(title0);
    expect(logContentCardClick).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(
      ContentCardEvent.Clicked,
      expect.objectContaining({
        contentcard: "Foo",
        campaign: "0",
        page: "Portfolio",
        type: "portfolio_carousel",
        location: LocationContentCard.Portfolio,
      }),
    );
  });

  test("renders nothing in Braze placement mode when no card has image_background or icon", () => {
    mockShouldDisplayBrazePlacement = true;

    render(<PortfolioContentCards />, {
      initialState: {
        dynamicContent: { desktopCards: desktopCardsForTopCarousel, portfolioCards: Cards },
        settingsPrivacy: {
          ...settingsPrivacyInitialState,
          analytics: true,
          personalizedRecommendations: true,
          consent: { consentDate: new Date().toISOString(), privacyPolicyVersion: 1 },
        },
      },
    });

    expect(screen.queryByText("Foo")).toBeNull();
    expect(screen.queryByText("Bar")).toBeNull();
  });

  test("renders leadingSlide alone when there are no portfolio cards", () => {
    render(<PortfolioContentCards leadingSlide={<div data-testid="upsell-leading" />} />, {
      initialState: {
        dynamicContent: { desktopCards: [], portfolioCards: [] },
        settingsPrivacy: {
          ...settingsPrivacyInitialState,
          analytics: true,
          personalizedRecommendations: true,
          consent: { consentDate: new Date().toISOString(), privacyPolicyVersion: 1 },
        },
      },
    });

    expect(screen.getByTestId("upsell-leading")).toBeInTheDocument();
  });

  test("with brazePlacement puts leadingSlide in the Lumen grid beside Braze (not a carousel)", async () => {
    mockShouldDisplayBrazePlacement = true;

    render(<PortfolioContentCards leadingSlide={<div data-testid="upsell-leading" />} />, {
      initialState: {
        dynamicContent: {
          desktopCards: desktopCardsForBrazeGrid,
          portfolioCards: CardsForBrazeGrid,
        },
        settingsPrivacy: {
          ...settingsPrivacyInitialState,
          analytics: true,
          personalizedRecommendations: true,
          consent: { consentDate: new Date().toISOString(), privacyPolicyVersion: 1 },
        },
      },
    });

    expect(await screen.findByTestId("upsell-leading")).toBeInTheDocument();
    // Grid max 2 slots: LNS + 1 Braze (Foo); Bar is truncated.
    expect(screen.getByText("Foo")).toBeVisible();
    expect(screen.queryByText("Bar")).toBeNull();
    expect(screen.queryByTestId("carousel-arrow-next")).not.toBeInTheDocument();
  });

  test("uses container-query classes to hide extra Braze banners on narrow placement width", async () => {
    mockShouldDisplayBrazePlacement = true;

    render(<PortfolioContentCards />, {
      initialState: {
        dynamicContent: {
          desktopCards: desktopCardsForBrazeGrid,
          portfolioCards: CardsForBrazeGrid,
        },
        settingsPrivacy: {
          ...settingsPrivacyInitialState,
          analytics: true,
          personalizedRecommendations: true,
          consent: { consentDate: new Date().toISOString(), privacyPolicyVersion: 1 },
        },
      },
    });

    expect(await screen.findByText("Foo")).toBeVisible();
    // JSDOM does not evaluate CSS container queries; assert the responsive grid contract instead.
    expect(screen.getByTestId("portfolio-braze-placement-grid")).toHaveClass(
      ...BRAZE_PLACEMENT_GRID_CLASS_NAME.split(" "),
    );
    expect(screen.getByText("Bar")).toBeInTheDocument();
  });

  test("classic path stacks leadingSlide above Braze carousel without truncating Braze cards", async () => {
    const threeCards = [
      ...Cards,
      {
        id: "2",
        title: "Baz",
        description: "Third card remains visible on classic path.",
        path: "ledger-live://deep-link",
        location: LocationContentCard.Portfolio,
      },
    ];

    render(<PortfolioContentCards leadingSlide={<div data-testid="upsell-leading" />} />, {
      initialState: {
        dynamicContent: {
          desktopCards: threeCards.map(asClassicBrazeCard),
          portfolioCards: threeCards,
        },
        settingsPrivacy: {
          ...settingsPrivacyInitialState,
          analytics: true,
          personalizedRecommendations: true,
          consent: { consentDate: new Date().toISOString(), privacyPolicyVersion: 1 },
        },
      },
    });

    expect(await screen.findByTestId("upsell-leading")).toBeInTheDocument();
    expect(screen.getByText("Foo")).toBeInTheDocument();
    expect(screen.getByText("Bar")).toBeInTheDocument();
    expect(screen.getByText("Baz")).toBeInTheDocument();
    // Braze-only carousel still has arrows when 2+ Braze slides.
    expect(screen.getByTestId("carousel-arrow-next")).toBeInTheDocument();
  });
});

describe("BottomCarouselContentCards", () => {
  test("render slides", async () => {
    const { user } = render(<BottomCarouselContentCards />, {
      initialState: {
        dynamicContent: {
          desktopCards: desktopCardsWithBottomPlacements,
          portfolioCards: [],
          bottomPortfolioCards: BottomCards,
        },
        settingsPrivacy: {
          ...settingsPrivacyInitialState,
          analytics: true,
          personalizedRecommendations: true,
          consent: { consentDate: new Date().toISOString(), privacyPolicyVersion: 1 },
        },
      },
    });

    const title0 = await screen.findByText("Foo");
    const tag0 = screen.getByText("New");
    const title1 = screen.getByText("Bar");

    expect(title0).toBeVisible();
    expect(tag0).toBeVisible();
    expect(title1).toBeVisible();

    expect(logCardDismissal).not.toHaveBeenCalled();
    const closeButtons = screen.getAllByRole("button", { name: /close/i });
    await user.click(closeButtons[1]);
    expect(logCardDismissal).toHaveBeenCalledWith(
      expect.objectContaining({ id: BottomCards[1].id }),
    );
    expect(track).toHaveBeenCalledWith(
      ContentCardEvent.Dismissed,
      expect.objectContaining({
        card: "3",
        page: "Portfolio",
        type: "portfolio_carousel",
        location: LocationContentCard.BottomPortfolio,
        displayedPosition: 1,
      }),
    );
    expect(title1).not.toBeInTheDocument();

    expect(logContentCardClick).not.toHaveBeenCalled();
    await user.click(title0);
    expect(logContentCardClick).toHaveBeenCalledTimes(1);
    expect(logContentCardClick).toHaveBeenCalledWith(
      expect.objectContaining({
        id: BottomCards[0].id,
        extras: expect.objectContaining({
          title: BottomCards[0].title,
          location: LocationContentCard.BottomPortfolio,
        }),
        url: BottomCards[0].id,
      }),
    );
    expect(track).toHaveBeenCalledWith(
      ContentCardEvent.Clicked,
      expect.objectContaining({
        contentcard: "Foo",
        link: "ledger-live://deep-link",
        campaign: "2",
        page: "Portfolio",
        type: "portfolio_carousel",
        location: LocationContentCard.BottomPortfolio,
        displayedPosition: 0,
      }),
    );
  });
});
