import React from "react";
import { Route, Routes, useNavigate } from "react-router";
import { getDeviceModel } from "@ledgerhq/devices";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { fireEvent, render, screen } from "tests/testSetup";
import LottieDebugger from "..";

const HUB = "/settings/debug";
const PAGE = "/settings/debug/lottie";

function Hub() {
  const navigate = useNavigate();
  return <button onClick={() => navigate(PAGE)}>Open Lotties</button>;
}

async function renderPageFromHub() {
  const view = render(
    <Routes>
      <Route path={HUB} element={<Hub />} />
      <Route path={PAGE} element={<LottieDebugger />} />
    </Routes>,
    { initialRoute: HUB },
  );
  await view.user.click(screen.getByRole("button", { name: "Open Lotties" }));
  return view;
}

const productName = (modelId: DeviceModelId) =>
  getDeviceModel(modelId).productName.replace(/\u00a0/g, " ");

const pickOption = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole("option", { name }));

const summary = () => screen.getByTestId("lottie-debugger-summary");

describe("Lottie debugger page", () => {
  it("opens on the Stax enterPinCode animation", async () => {
    await renderPageFromHub();

    expect(summary()).toHaveTextContent(
      `Showing 'enterPinCode' for ${productName(DeviceModelId.stax)}`,
    );
  });

  it("changes the device model from its selector", async () => {
    const { user } = await renderPageFromHub();

    await user.click(screen.getByRole("combobox", { name: "Device model" }));
    await pickOption(productName(DeviceModelId.nanoSP));

    expect(summary()).toHaveTextContent(
      `Showing 'enterPinCode' for ${productName(DeviceModelId.nanoSP)}`,
    );
  });

  it("changes the animation from its selector and says when two keys share one animation", async () => {
    const { user } = await renderPageFromHub();

    await user.click(screen.getByRole("combobox", { name: "Animation" }));
    expect(await screen.findByRole("option", { name: /enterPinCode/ })).toHaveTextContent(
      "Same animation as plugAndPinCode",
    );
    await pickOption("quitApp");

    expect(summary()).toHaveTextContent(`Showing 'quitApp' for ${productName(DeviceModelId.stax)}`);
  });

  it("goes back to the hub", async () => {
    const { user } = await renderPageFromHub();

    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.getByRole("button", { name: "Open Lotties" })).toBeInTheDocument();
    expect(screen.queryByTestId("lottie-debugger")).not.toBeInTheDocument();
  });
});
