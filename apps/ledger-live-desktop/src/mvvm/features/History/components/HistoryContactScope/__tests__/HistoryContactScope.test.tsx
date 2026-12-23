import React from "react";
import { render, screen } from "tests/testSetup";
import { mockMeContact } from "@domain/entity-contact/schema.mock";
import { HistoryContactScope } from "..";

describe("HistoryContactScope", () => {
  it("should render the Me avatar from the given url", () => {
    render(
      <HistoryContactScope contact={mockMeContact()} meAvatarUrl="https://cdn.test/chosen.png" />,
    );

    expect(screen.getByTestId("contacts-avatar-contact-me").querySelector("img")).toHaveAttribute(
      "src",
      "https://cdn.test/chosen.png",
    );
  });
});
