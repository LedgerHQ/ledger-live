import React from "react";
import { render, screen } from "tests/testSetup";
import { UserAvatarView } from "../UserAvatarView";

describe("UserAvatarView", () => {
  it.each([
    { showNotification: false, unseenCount: 0, expectedLabel: "Avatar" },
    { showNotification: true, unseenCount: 1, expectedLabel: "Avatar, 1 unseen notification" },
    { showNotification: true, unseenCount: 5, expectedLabel: "Avatar, 5 unseen notifications" },
  ])(
    "renders aria-label '$expectedLabel' for showNotification=$showNotification, unseenCount=$unseenCount",
    ({ showNotification, unseenCount, expectedLabel }) => {
      render(
        <UserAvatarView
          avatarUrl="https://cdn.test/yellow/beer.png"
          showNotification={showNotification}
          unseenCount={unseenCount}
        />,
      );

      expect(screen.getByTestId("my-wallet-avatar")).toBeInTheDocument();
      expect(screen.getByRole("img", { name: expectedLabel })).toBeInTheDocument();
    },
  );

  it("shows the edit badge when the avatar can be edited", () => {
    render(
      <UserAvatarView
        avatarUrl="https://cdn.test/yellow/beer.png"
        showNotification={false}
        unseenCount={0}
        showEditBadge
      />,
    );

    expect(screen.getByTestId("user-avatar-edit-badge")).toBeInTheDocument();
  });

  it("draws the pencil of the edit badge in the base text colour", () => {
    render(
      <UserAvatarView
        avatarUrl="https://cdn.test/yellow/beer.png"
        showNotification={false}
        unseenCount={0}
        showEditBadge
      />,
    );

    expect(screen.getByTestId("user-avatar-edit-badge")).toHaveClass("text-base");
  });

  it("shows no edit badge by default", () => {
    render(
      <UserAvatarView
        avatarUrl="https://cdn.test/yellow/beer.png"
        showNotification={false}
        unseenCount={0}
      />,
    );

    expect(screen.queryByTestId("user-avatar-edit-badge")).not.toBeInTheDocument();
  });
});
