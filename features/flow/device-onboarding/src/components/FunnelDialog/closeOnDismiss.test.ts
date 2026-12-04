import { closeOnDismiss } from "./closeOnDismiss";

describe("closeOnDismiss", () => {
  it("raises the close when the dialog asks to close", () => {
    const onClose = jest.fn();

    closeOnDismiss(onClose)(false);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does nothing when the dialog asks to open", () => {
    const onClose = jest.fn();

    closeOnDismiss(onClose)(true);

    expect(onClose).not.toHaveBeenCalled();
  });
});
