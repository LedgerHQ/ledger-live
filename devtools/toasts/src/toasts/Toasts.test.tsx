import { toast } from "@ledgerhq/lumen-ui-react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Toasts from "./Toasts";
import { getToastCaseGroups } from "./cases";
import type { ToastsToolProps } from "../types";

jest.mock("@ledgerhq/lumen-ui-react", () => ({
  ...jest.requireActual("@ledgerhq/lumen-ui-react"),
  toast: {
    info: jest.fn(() => ({ id: "info" })),
    success: jest.fn(() => ({ id: "success" })),
    warning: jest.fn(() => ({ id: "warning" })),
    error: jest.fn(() => ({ id: "error" })),
    loading: jest.fn(() => ({ id: "loading" })),
    promise: jest.fn(),
    update: jest.fn(),
    dismiss: jest.fn(),
    dismissAll: jest.fn(),
  },
}));

const onShow = jest.fn();
const props: ToastsToolProps = { broadcast: { onShow, unavailableReason: null } };

const cardOf = (label: string) => screen.getByRole("button", { name: label });

describe("Toasts", () => {
  beforeEach(() => jest.clearAllMocks());

  it("lists every case as a card and a Dismiss all button", () => {
    render(<Toasts {...props} />);

    const cases = getToastCaseGroups(props).flatMap(group => group.cases);
    for (const toastCase of cases) {
      expect(cardOf(toastCase.label)).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Dismiss all" })).toBeInTheDocument();
  });

  it("asks the app to show the transaction toast", async () => {
    render(<Toasts {...props} />);

    await userEvent.click(cardOf("Transaction sent"));

    expect(onShow).toHaveBeenCalledTimes(1);
  });

  it("disables the transaction toast and says why when the app has no operation", () => {
    const unavailableReason = "Add an account with an operation first.";
    render(<Toasts broadcast={{ onShow, unavailableReason }} />);

    expect(cardOf("Transaction sent")).toBeDisabled();
    expect(screen.getByText(unavailableReason)).toBeInTheDocument();
  });

  it("queues five persistent toasts", async () => {
    render(<Toasts {...props} />);

    await userEvent.click(cardOf("Fill the queue"));

    expect(toast.info).toHaveBeenCalledTimes(5);
    expect(toast.info).toHaveBeenLastCalledWith({ title: "Queued toast 5 of 5", duration: 0 });
  });

  it("dismisses every toast", async () => {
    render(<Toasts {...props} />);

    await userEvent.click(screen.getByRole("button", { name: "Dismiss all" }));

    expect(toast.dismissAll).toHaveBeenCalledTimes(1);
  });
});
