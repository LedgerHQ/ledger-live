import React from "react";
import { render, screen } from "tests/testSetup";
import { CHOSEN_AVATAR_TEST_URL } from "@features/platform-avatar/testing";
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
          avatarUrl={CHOSEN_AVATAR_TEST_URL}
          showNotification={showNotification}
          unseenCount={unseenCount}
        />,
      );

      expect(screen.getByTestId("my-wallet-avatar")).toBeInTheDocument();
      expect(screen.getByRole("img", { name: expectedLabel })).toBeInTheDocument();
    },
  );

  it("shows the edit badge when showEditBadge is set", () => {
    render(
      <UserAvatarView
        avatarUrl={CHOSEN_AVATAR_TEST_URL}
        showNotification={false}
        unseenCount={0}
        showEditBadge
      />,
    );

    expect(screen.getByTestId("user-avatar-edit-badge")).toBeInTheDocument();
  });

  it("shows no edit badge by default", () => {
    render(
      <UserAvatarView
        avatarUrl={CHOSEN_AVATAR_TEST_URL}
        showNotification={false}
        unseenCount={0}
      />,
    );

    expect(screen.queryByTestId("user-avatar-edit-badge")).not.toBeInTheDocument();
  });

  it("renders the avatar from the given url", () => {
    render(
      <UserAvatarView
        avatarUrl="https://cdn.test/chosen.png"
        showNotification={false}
        unseenCount={0}
      />,
    );

    expect(screen.getByTestId("my-wallet-avatar").querySelector("img")).toHaveAttribute(
      "src",
      "https://cdn.test/chosen.png",
    );
  });
});
