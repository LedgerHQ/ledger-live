import React from "react";
import { Text } from "react-native";
import { render, screen } from "@tests/test-renderer";
import { TermsOfUseToolScreen } from "./TermsOfUseToolScreen";

const mockUnaccept = jest.fn();
jest.mock("~/logic/terms", () => ({
  useUnacceptGeneralTerms: () => mockUnaccept,
}));
jest.mock("~/components/CheckTermOfUseUpdate", () => ({
  __esModule: true,
  default: () => <Text>terms update modal</Text>,
}));

describe("TermsOfUseToolScreen", () => {
  beforeEach(() => mockUnaccept.mockClear());

  it("marks the terms as not accepted when it opens, and again on reset", async () => {
    const { user } = render(<TermsOfUseToolScreen />);
    expect(mockUnaccept).toHaveBeenCalledTimes(1);
    expect(screen.getByText("terms update modal")).toBeOnTheScreen();

    await user.press(screen.getByText("Reset"));

    expect(mockUnaccept).toHaveBeenCalledTimes(2);
  });
});
