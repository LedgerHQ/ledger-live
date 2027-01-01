import React from "react";
import { FirmwareNotRecognized } from "@ledgerhq/live-common/errors";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { TranslatedError } from "./TranslatedError";

describe("TranslatedError with a provider error", () => {
  it.each([
    [true, 'select "Debug"'],
    [false, 'select "Experimental features"'],
  ])(
    "GIVEN newSettings=%s, WHEN the description renders, THEN it should say to %s",
    (enabled, expected) => {
      // GIVEN
      const overrideInitialState = withFlagOverrides({ newSettings: { enabled } });

      // WHEN
      render(<TranslatedError error={new FirmwareNotRecognized()} field="description" />, {
        overrideInitialState,
      });

      // THEN
      expect(screen.getByText(expected, { exact: false })).toBeVisible();
    },
  );
});
