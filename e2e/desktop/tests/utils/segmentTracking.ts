import { expect, type Response } from "@playwright/test";
import { step } from "tests/misc/reporters/step";
import { PageHolder } from "tests/page/abstractClasses";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

const SEGMENT_TRACK_URL = "https://api.segment.io/v1/t";

export class SegmentTracking extends PageHolder {
  private readonly trackResponses: Response[] = [];

  private readonly hasAcceptedEventWithUserId = () =>
    this.trackResponses.some(
      response => response.status() === 200 && !!response.request().postDataJSON()?.userId,
    );

  @step("Record the events the app sends to Segment")
  recordTrackedEvents(): Promise<void> {
    this.page.on("response", response => {
      if (response.url() === SEGMENT_TRACK_URL) this.trackResponses.push(response);
    });
    return Promise.resolve();
  }

  @step("Expect Segment to accept an event tracked with the user id")
  async expectEventTrackedWithUserId() {
    await this.softExpect(
      async soft => {
        await soft
          .poll(this.hasAcceptedEventWithUserId, {
            message: `No ${SEGMENT_TRACK_URL} request carrying a userId got a 200`,
          })
          .toBe(true);
      },
      { timeout: TIMEOUT.large },
    );
  }

  @step("Expect no event tracked with a user id during the observation window")
  async expectNoEventTrackedWithUserId() {
    await new Promise(resolve => setTimeout(resolve, TIMEOUT.small));
    expect(
      this.hasAcceptedEventWithUserId(),
      `${SEGMENT_TRACK_URL} accepted an event carrying a userId`,
    ).toBe(false);
  }
}
