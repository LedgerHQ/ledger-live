import React from "react";
import { render, screen } from "@tests/test-renderer";
import FamilyAppEffects from "../FamilyAppEffects";

jest.mock("~/generated/appEffect", () => {
  const { Text } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: {
      alpha: () => <Text>alpha effect</Text>,
      beta: () => <Text>beta effect</Text>,
    },
  };
});

describe("FamilyAppEffects", () => {
  it("mounts the effect of every family", () => {
    render(<FamilyAppEffects />);

    expect(screen.getByText("alpha effect")).toBeVisible();
    expect(screen.getByText("beta effect")).toBeVisible();
  });
});
