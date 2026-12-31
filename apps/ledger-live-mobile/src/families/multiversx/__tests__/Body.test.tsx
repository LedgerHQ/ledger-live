import React from "react";
import { HttpResponse, http, server } from "@tests/server";
import { render, screen } from "@tests/test-renderer";
import Body from "../components/Body";
import { makeDelegation, makeMultiversXAccount } from "../__mocks__/account.mock";
import { PROVIDER_NAME, PROVIDERS, PROVIDERS_URL } from "../__mocks__/providers.mock";

describe("MultiversX account Body", () => {
  beforeEach(() => {
    server.use(http.get(PROVIDERS_URL, () => HttpResponse.json(PROVIDERS)));
  });

  it("should show the provider of each delegation from the delegation API", async () => {
    render(<Body account={makeMultiversXAccount([makeDelegation()])} />);

    const providerLabels = await screen.findAllByText(PROVIDER_NAME);

    expect(providerLabels[0]).toBeVisible();
  });
});
