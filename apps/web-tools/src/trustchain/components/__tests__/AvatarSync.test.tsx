import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import { AvatarSync, nextAvatar, SAMPLE_COLOR_IDS, SAMPLE_ICON_IDS } from "../AvatarSync";

jest.mock("@ledgerhq/lumen-ui-react", () => {
  const React = jest.requireActual<typeof import("react")>("react");

  return {
    Button: ({ children, ...props }: React.ComponentProps<"button">) =>
      React.createElement("button", props, children),
  };
});

describe("AvatarSync", () => {
  it("should show that no avatar was chosen", () => {
    render(<AvatarSync avatar={null} onPickNext={jest.fn()} />);

    expect(screen.getByText("Not chosen")).not.toBeNull();
  });

  it("should show the chosen icon and colour and pick the next one on click", async () => {
    const user = userEvent.setup();
    const onPickNext = jest.fn();

    render(
      <AvatarSync avatar={mockAvatar({ icon: "dog", color: "blue" })} onPickNext={onPickNext} />,
    );
    await user.click(screen.getByRole("button", { name: "Pick next avatar" }));

    expect(screen.getByText("Icon: dog, color: blue")).not.toBeNull();
    expect(onPickNext).toHaveBeenCalledTimes(1);
  });

  it("should start from the first icon and colour when none was chosen", () => {
    expect(nextAvatar(null)).toEqual({ icon: SAMPLE_ICON_IDS[0], color: SAMPLE_COLOR_IDS[0] });
  });

  it("should wrap around after the last icon and colour", () => {
    const last = mockAvatar({
      icon: SAMPLE_ICON_IDS[SAMPLE_ICON_IDS.length - 1],
      color: SAMPLE_COLOR_IDS[SAMPLE_COLOR_IDS.length - 1],
    });

    expect(nextAvatar(last)).toEqual({ icon: SAMPLE_ICON_IDS[0], color: SAMPLE_COLOR_IDS[0] });
  });
});
