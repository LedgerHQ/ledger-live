import React from "react";
import { render, screen } from "../../__tests__/render";
import { isStepDialogOpen, isStepHeaderHidden } from "../../__tests__/stepLayout";
import { OsUpdateStepLayout } from "./OsUpdateStepLayout";

type LayoutProps = Partial<React.ComponentProps<typeof OsUpdateStepLayout>>;

const renderLayout = (props: LayoutProps = {}) =>
  render(<OsUpdateStepLayout onUserClose={jest.fn()} isCloseConfirmationOpen={false} {...props} />);

describe("OsUpdateStepLayout", () => {
  it("renders the screen when there is no sheet", () => {
    renderLayout({ screen: <p>the screen</p> });

    expect(screen.getByText("the screen")).toBeVisible();
    expect(isStepHeaderHidden()).toBe(false);
  });

  it("renders the sheet content instead of the screen", () => {
    renderLayout({ screen: <p>the screen</p>, sheet: { content: <p>the sheet</p> } });

    expect(screen.getByText("the sheet")).toBeVisible();
    expect(screen.queryByText("the screen")).toBeNull();
  });

  it("keeps the header with its close button for a sheet that can be closed", () => {
    renderLayout({ sheet: { content: <p>the sheet</p> } });

    expect(screen.getByRole("button", { name: "Close" })).toBeVisible();
    expect(isStepHeaderHidden()).toBe(false);
  });

  it("hides the header for a sheet that asks for it", () => {
    renderLayout({ sheet: { content: <p>the sheet</p>, hideHeader: true } });

    expect(isStepHeaderHidden()).toBe(true);
  });

  it("asks to close from the header close button", async () => {
    const onUserClose = jest.fn();
    const { user } = renderLayout({ onUserClose });

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onUserClose).toHaveBeenCalledTimes(1);
  });

  it("yields the modal to the close confirmation while it is open", () => {
    renderLayout({ sheet: { content: <p>the sheet</p> }, isCloseConfirmationOpen: true });

    expect(isStepDialogOpen()).toBe(false);
    expect(screen.queryByText("the sheet")).toBeNull();
  });

  it("brings the modal back once the close confirmation is dismissed", () => {
    const { rerender } = renderLayout({
      sheet: { content: <p>the sheet</p> },
      isCloseConfirmationOpen: true,
    });

    rerender(
      <OsUpdateStepLayout
        sheet={{ content: <p>the sheet</p> }}
        onUserClose={jest.fn()}
        isCloseConfirmationOpen={false}
      />,
    );

    expect(screen.getByText("the sheet")).toBeVisible();
  });
});
