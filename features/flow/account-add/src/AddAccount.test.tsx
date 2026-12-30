import React from "react";
import { render } from "@testing-library/react";
import { AddAccount } from "./AddAccount";
import type { AddAccountFlowProps } from "./AddAccount.types";

const mockViewModel = jest.fn();

jest.mock("./useAddAccountFlowViewModel", () => ({
  useAddAccountFlowViewModel: () => mockViewModel(),
}));
jest.mock("./AddAccountView", () => ({ AddAccountView: () => null }));
jest.mock("./sessions/ScanSession", () => ({ ScanSession: () => null }));
jest.mock("./sessions/CompleteSession", () => ({ CompleteSession: () => null }));

const flowModel = (view: { visible: boolean; scanning: object | null }) => ({
  scan: null,
  complete: null,
  view,
});

const flow = (onPageVisibleChange: (visible: boolean) => void) => (
  <AddAccount {...({ onPageVisibleChange } as unknown as AddAccountFlowProps<undefined, string>)} />
);

describe("AddAccount", () => {
  it("reports when a page of the flow shows and when it goes away", () => {
    const onPageVisibleChange = jest.fn();
    mockViewModel.mockReturnValue(flowModel({ visible: false, scanning: null }));
    const { rerender } = render(flow(onPageVisibleChange));

    expect(onPageVisibleChange).toHaveBeenLastCalledWith(false);

    mockViewModel.mockReturnValue(flowModel({ visible: false, scanning: {} }));
    rerender(flow(onPageVisibleChange));

    expect(onPageVisibleChange).toHaveBeenLastCalledWith(true);

    mockViewModel.mockReturnValue(flowModel({ visible: true, scanning: null }));
    rerender(flow(onPageVisibleChange));

    expect(onPageVisibleChange).toHaveBeenLastCalledWith(true);
  });
});
