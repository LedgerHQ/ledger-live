import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { fakeLottieDebuggerProps } from "../testing/fakeLottieDebugger";
import { I18nWrapper } from "../testing/i18nWrapper";
import { LottieDebugger } from "./LottieDebugger";
import { LOTTIE_ANIMATION_KEYS } from "./lottieAnimationKeys";

const renderDebugger = () =>
  render(
    <I18nWrapper>
      <LottieDebugger {...fakeLottieDebuggerProps} />
    </I18nWrapper>,
  );

describe("LottieDebugger on desktop", () => {
  it.each([
    {
      picks: [],
      summary: "Showing 'enterPinCode' for Stax",
      light: "stax/light/plugAndPinCode",
      dark: "stax/dark/plugAndPinCode",
    },
    {
      picks: ["Nano X", "quitApp"],
      summary: "Showing 'quitApp' for Nano X",
      light: "nanoX/light/quitApp",
      dark: "nanoX/dark/quitApp",
    },
    {
      picks: ["Flex"],
      summary: "Showing 'enterPinCode' for Flex",
      light: "no animation",
      dark: "no animation",
    },
  ])("previews $summary in light and dark", async ({ picks, summary, light, dark }) => {
    renderDebugger();

    for (const name of picks) await userEvent.click(screen.getByRole("option", { name }));

    expect(screen.getByTestId("settings-debug-lottie-summary")).toHaveTextContent(summary);
    expect(screen.getByTestId("settings-debug-lottie-light")).toHaveTextContent(light);
    expect(screen.getByTestId("settings-debug-lottie-dark")).toHaveTextContent(dark);
  });

  it("lists the models in order and every key, flagging shared animations", () => {
    renderDebugger();
    const [models, animations] = screen.getAllByRole("listbox").map(listbox =>
      within(listbox)
        .getAllByRole("option")
        .map(option => option.textContent),
    );
    const sharedWith: Partial<Record<string, string>> = {
      enterPinCode: "plugAndPinCode",
      sign: "quitApp",
    };

    expect(models).toEqual(["Nano X", "Stax", "Flex"]);
    expect(animations).toEqual(
      LOTTIE_ANIMATION_KEYS.map(key =>
        sharedWith[key] ? `${key}Same animation as ${sharedWith[key]}` : key,
      ),
    );
  });
});
