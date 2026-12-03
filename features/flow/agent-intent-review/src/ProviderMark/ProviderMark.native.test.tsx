import React from "react";
import { act, render, screen } from "@testing-library/react-native";
import { ProviderMark } from "./ProviderMark";

type RenderedChild = ReturnType<typeof screen.getByTestId> | string;

const ICON_URL = "https://cdn.live.ledger.com/icons/providers/boxed/oneinch.svg";

describe("ProviderMark (Native)", () => {
  it("should load the provider icon from the Ledger CDN", () => {
    render(<ProviderMark provider={{ label: "One Inch", iconUrl: ICON_URL }} />);

    expect(screen.getByTestId("agent-intent-provider-icon")).toBeVisible();
  });

  it("should show the first letter when the provider has no icon", () => {
    render(<ProviderMark provider={{ label: "newdex" }} />);

    expect(screen.getByText("N")).toBeVisible();
  });

  it("should fall back to the first letter when the icon cannot load", () => {
    render(<ProviderMark provider={{ label: "One Inch", iconUrl: ICON_URL }} />);

    const icon = screen.getByTestId("agent-intent-provider-icon");
    act(() =>
      icon.children.filter((child: RenderedChild) => typeof child !== "string")[0]?.props.onError(),
    );

    expect(screen.getByTestId("agent-intent-provider-letter")).toBeVisible();
  });
});
