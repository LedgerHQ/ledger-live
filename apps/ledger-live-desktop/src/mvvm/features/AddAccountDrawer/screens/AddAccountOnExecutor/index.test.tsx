import React from "react";
import { act, render, screen } from "tests/testSetup";
import type { AddAccountFlowProps } from "@features/flow-account-add";
import { useExecutorDialogOpen } from "~/renderer/components/DeviceAction/ExecutorDialogOpen";
import AddAccountOnExecutor from ".";
import type { AddAccountOnExecutorProps } from "./types";

type FlowProps = AddAccountFlowProps<unknown, string>;

let reportPageVisible: (pageVisible: boolean) => void = () => undefined;

jest.mock("@features/flow-account-add", () => ({
  AddAccount: ({ onPageVisibleChange }: FlowProps) => {
    reportPageVisible = onPageVisibleChange ?? (() => undefined);
    return null;
  },
}));
jest.mock("./useAddAccountOnExecutorViewModel", () => {
  const { useState } = jest.requireActual("react");
  return {
    useAddAccountOnExecutorViewModel: () => {
      const [pageVisible, onPageVisibleChange] = useState(false);
      return { flow: {}, theme: "dark", pageVisible, onPageVisibleChange };
    },
  };
});
jest.mock("~/renderer/components/DeviceAction/DeviceBlocker", () => ({
  DeviceBlocker: () => null,
}));

function DrawerHiddenProbe() {
  return <span data-testid="probe">{String(useExecutorDialogOpen())}</span>;
}

describe("AddAccountOnExecutor", () => {
  it("keeps the drawer hidden until the flow shows a page of its own", () => {
    render(
      <>
        <AddAccountOnExecutor {...({} as AddAccountOnExecutorProps)} />
        <DrawerHiddenProbe />
      </>,
    );

    expect(screen.getByTestId("probe")).toHaveTextContent("true");

    act(() => reportPageVisible(true));

    expect(screen.getByTestId("probe")).toHaveTextContent("false");

    act(() => reportPageVisible(false));

    expect(screen.getByTestId("probe")).toHaveTextContent("true");
  });
});
