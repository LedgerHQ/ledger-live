import React from "react";
import { Text } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { useItemContext } from "react-native-sortables";
import { SortableListItemShadow } from "../components/SortableList/SortableListItemShadow";

jest.mock("react-native-sortables", () => ({
  useItemContext: jest.fn(),
}));

function mockActivationProgress(activationProgress: number) {
  jest.mocked(useItemContext).mockReturnValue({
    activationAnimationProgress: { value: activationProgress },
  } as unknown as ReturnType<typeof useItemContext>);
}

function renderShadow() {
  render(
    <SortableListItemShadow opacity={0.16} radius={12} elevation={6}>
      <Text>row</Text>
    </SortableListItemShadow>,
  );
  return screen.root;
}

describe("SortableListItemShadow", () => {
  it("casts no shadow on a row at rest", () => {
    mockActivationProgress(0);

    expect(renderShadow()).toHaveStyle({ elevation: 0, shadowOpacity: 0, shadowRadius: 12 });
  });

  it("raises the dragged row and fades its shadow in with the activation", () => {
    mockActivationProgress(0.5);

    expect(renderShadow()).toHaveStyle({ elevation: 6, shadowOpacity: 0.08, shadowColor: "black" });
  });

  it("casts the full shadow once the row is fully lifted", () => {
    mockActivationProgress(1);

    expect(renderShadow()).toHaveStyle({ elevation: 6, shadowOpacity: 0.16 });
  });
});
