import React from "react";
import { render, screen } from "tests/testSetup";
import { ContactIdSchema } from "@domain/entity-contact";
import { OperationDetailsContactView } from "../OperationDetailsContactView";

describe("OperationDetailsContactView", () => {
  it("should show the contact name with its avatar", () => {
    render(
      <OperationDetailsContactView
        contact={{
          name: "Payee 1",
          contactId: ContactIdSchema.parse("contact-payee"),
          rawName: "Payee 1",
          isMe: false,
          meAvatarUrl: "https://cdn.test/me.png",
        }}
      />,
    );

    expect(screen.getByTestId("operation-details-contact")).toBeVisible();
    expect(screen.getByText("Payee 1")).toBeVisible();
    expect(screen.getByTestId("contacts-avatar-contact-payee")).toBeVisible();
  });

  it("should render the Me avatar from the given url", () => {
    render(
      <OperationDetailsContactView
        contact={{
          name: "My addresses (Me)",
          contactId: ContactIdSchema.parse("contact-me"),
          rawName: "Me",
          isMe: true,
          meAvatarUrl: "https://cdn.test/chosen.png",
        }}
      />,
    );

    expect(screen.getByTestId("contacts-avatar-contact-me").querySelector("img")).toHaveAttribute(
      "src",
      "https://cdn.test/chosen.png",
    );
  });
});
