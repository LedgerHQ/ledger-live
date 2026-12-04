import React from "react";
import BigNumber from "bignumber.js";
import type { Transaction } from "@ledgerhq/live-common/families/xrp/types";
import { render, screen } from "@tests/test-renderer";
import RecipientRow from "./RecipientRow";

const transaction: Transaction = {
  family: "xrp",
  amount: new BigNumber(0),
  recipient: "rIssuerAddress",
  useAllAmount: false,
  fees: null,
  networkInfo: null,
  tag: null,
};

function namedError(name: string): Error {
  const error = new Error(name);
  error.name = name;
  return error;
}

function renderRow(issues: { warning?: Error; error?: Error }) {
  return render(
    <RecipientRow
      onChangeText={jest.fn()}
      onRecipientFieldFocus={jest.fn()}
      transaction={transaction}
      {...issues}
    />,
  );
}

describe("RecipientRow", () => {
  it("explains the send-to-issuer warning and links to the article", () => {
    renderRow({ warning: namedError("XrpSendToIssuer") });

    expect(screen.getByTestId("send-recipient-error")).toHaveTextContent(
      "Sending to the token's issuer",
    );
    expect(screen.getByTestId("send-recipient-error-description")).toHaveTextContent(
      "These tokens will be destroyed and won't be credited to anyone.",
    );
    expect(screen.getByTestId("learn-more-link")).toBeVisible();
  });

  it("shows only the title of a warning without a description", () => {
    renderRow({ warning: namedError("InvalidAddress") });

    expect(screen.getByTestId("send-recipient-error")).toBeVisible();
    expect(screen.queryByTestId("send-recipient-error-description")).toBeNull();
  });

  it("explains an error that has a description", () => {
    renderRow({ error: namedError("XrpRecipientTokenNotAdded") });

    expect(screen.getByTestId("send-recipient-error")).toHaveTextContent(
      "This recipient can't receive this token yet",
    );
    expect(screen.getByTestId("send-recipient-error-description")).toHaveTextContent(
      "Ask them to add it first.",
    );
  });

  it("shows only the title of an error without a description", () => {
    renderRow({ error: namedError("InvalidAddress") });

    expect(screen.getByTestId("send-recipient-error")).toBeVisible();
    expect(screen.queryByTestId("send-recipient-error-description")).toBeNull();
  });
});
