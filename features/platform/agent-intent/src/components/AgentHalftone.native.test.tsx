import React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { makeMutable } from "react-native-reanimated";
import { AgentHeroAvatar } from "./AgentAvatar";
import { AgentHalftone, AgentHalftoneScrollView } from "./AgentHalftone";
import { HeroScroll } from "./headerCollapse";

function hidden(testID: string) {
  return screen.getByTestId(testID, { includeHiddenElements: true });
}

function collapsedTitle() {
  return hidden("agent-intent-collapsed-title");
}

// The jest mock computes animated styles on render only; the app runs them on every frame.
function renderScrolled(ui: React.ReactElement) {
  const view = render(ui);
  return {
    scrollTo(y: number) {
      fireEvent.scroll(screen.getByTestId("page"), { nativeEvent: { contentOffset: { x: 0, y } } });
      view.rerender(React.cloneElement(ui));
    },
  };
}

function stopColours() {
  return screen.UNSAFE_root.findAll(node => node.props.stopOpacity !== undefined, {
    deep: true,
  }).map(stop => stop.props.stopColor);
}

describe("AgentHalftone (Native)", () => {
  it("should tint the halftone with the palette of the agent", () => {
    render(<AgentHalftone avatar={{ shape: 2, palette: 2 }} />);

    expect(screen.getByTestId("agent-intent-halftone")).toBeOnTheScreen();
    expect(new Set(stopColours())).toEqual(new Set(["#DDB3FF"]));
  });

  it("should draw nothing for an agent without a mark", () => {
    render(<AgentHalftone avatar={undefined} />);

    expect(screen.queryByTestId("agent-intent-halftone")).toBeNull();
  });

  it("should scroll the halftone away with the page that starts under the header", () => {
    render(
      <AgentHalftoneScrollView avatar={{ shape: 2, palette: 2 }} headerHeight={56} testID="page">
        <Text>Page</Text>
      </AgentHalftoneScrollView>,
    );

    const page = screen.getByTestId("page");
    expect(within(page).getByTestId("agent-intent-halftone")).toBeOnTheScreen();
    expect(within(page).getByText("Page").parent).toHaveStyle({ marginTop: 56 });
  });

  it("should show the page background behind the header only while the content is under it", () => {
    const { scrollTo } = renderScrolled(
      <AgentHalftoneScrollView avatar={{ shape: 2, palette: 2 }} headerHeight={56} testID="page">
        <Text>Page</Text>
      </AgentHalftoneScrollView>,
    );
    expect(screen.getByTestId("agent-intent-header-backdrop")).toHaveStyle({
      height: 56,
      opacity: 0,
    });

    scrollTo(120);
    expect(screen.getByTestId("agent-intent-header-backdrop")).toHaveStyle({ opacity: 1 });

    scrollTo(0);
    expect(screen.getByTestId("agent-intent-header-backdrop")).toHaveStyle({ opacity: 0 });
  });

  it("should collapse the top bar over the first 120px of scroll, as on the web app", async () => {
    const { scrollTo } = renderScrolled(
      <AgentHalftoneScrollView
        avatar={{ shape: 2, palette: 2 }}
        headerHeight={100}
        hero={<AgentHeroAvatar avatar={{ shape: 2, palette: 2 }} size={96} replayLabel="Replay" />}
        collapsedTitle="New agent"
        testID="page"
      >
        <Text>Page</Text>
      </AgentHalftoneScrollView>,
    );
    await act(async () => {});
    expect(
      within(collapsedTitle()).getByText("New agent", { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(collapsedTitle()).toHaveStyle({ top: 0, height: 100 });
    expect(hidden("agent-intent-top-bar-title")).toHaveStyle({
      height: 64,
      opacity: 0,
      transform: [{ translateY: -0 }, { scale: 1 }],
    });
    expect(screen.getByTestId("agent-intent-hero")).toHaveStyle({
      transformOrigin: "top",
      transform: [{ translateY: 0 }, { scale: 1 }],
    });
    expect(screen.getByTestId("agent-intent-hero-image")).toHaveStyle({ opacity: 1 });

    scrollTo(120);

    expect(hidden("agent-intent-top-bar-title")).toHaveStyle({
      opacity: 1,
      transform: [{ translateY: -6 }, { scale: 0.8 }],
    });
    expect(hidden("agent-intent-header-backdrop")).toHaveStyle({
      transform: [{ translateY: -12 }],
    });
    expect(screen.getByTestId("agent-intent-hero")).toHaveStyle({
      transform: [{ translateY: 24 }, { scale: 0.88 }],
    });
  });

  it("should tell the host's top bar how far the page is scrolled, until the page is gone", () => {
    const scrollY = makeMutable(0);
    render(
      <AgentHalftoneScrollView
        avatar={{ shape: 2, palette: 2 }}
        headerHeight={56}
        scrollY={scrollY}
        testID="page"
      >
        <Text>Page</Text>
      </AgentHalftoneScrollView>,
    );

    fireEvent.scroll(screen.getByTestId("page"), {
      nativeEvent: { contentOffset: { x: 0, y: 80 } },
    });
    expect(scrollY.get()).toBe(80);

    screen.unmount();
    expect(scrollY.get()).toBe(0);
  });

  it("should fade the hero image as the top bar collapses", async () => {
    render(
      <HeroScroll.Provider value={{ get: () => 120 } as never}>
        <AgentHeroAvatar avatar={{ shape: 2, palette: 2 }} size={96} replayLabel="Replay" />
      </HeroScroll.Provider>,
    );
    await act(async () => {});

    expect(
      StyleSheet.flatten(screen.getByTestId("agent-intent-hero-image").props.style).opacity,
    ).toBeCloseTo(0.15);
  });
});
