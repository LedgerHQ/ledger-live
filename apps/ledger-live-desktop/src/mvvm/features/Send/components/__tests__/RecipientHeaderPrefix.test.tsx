import React from "react";
import { render, screen } from "tests/testSetup";
import { RecipientHeaderPrefix } from "../RecipientHeaderPrefix";

describe("RecipientHeaderPrefix", () => {
  it("should render the Me avatar from the given url", () => {
    render(
      <RecipientHeaderPrefix
        contact={{ id: "contact-me", name: "Me", isMe: true }}
        meAvatarUrl="https://cdn.test/chosen.png"
      >
        To
      </RecipientHeaderPrefix>,
    );

    expect(
      screen.getByTestId("send-recipient-contact-avatar").querySelector("img"),
    ).toHaveAttribute("src", "https://cdn.test/chosen.png");
  });
});
