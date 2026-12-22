import React from "react";
import { render, screen } from "@tests/test-renderer";
import { ContactIdSchema } from "@domain/entity-contact";
import { OperationDetailsContactView } from "../OperationDetailsContactView";

const meContact = {
  name: "My addresses (Me)",
  contactId: ContactIdSchema.parse("contact-me"),
  rawName: "Me",
  isMe: true,
};

describe("OperationDetailsContactView", () => {
  it("should render the Me avatar from the given url", () => {
    render(
      <OperationDetailsContactView
        contact={{ ...meContact, meAvatarUrl: "https://cdn.test/chosen.png" }}
      />,
    );

    expect(screen.getByTestId("avatar-image").props.source).toEqual({
      uri: "https://cdn.test/chosen.png",
    });
  });
});
