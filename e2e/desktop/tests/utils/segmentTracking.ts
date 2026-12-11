import { expect, type Response } from "@playwright/test";
import { step } from "tests/misc/reporters/step";
import { PageHolder } from "tests/page/abstractClasses";
import { INTERVAL, TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

const SEGMENT_TRACK_URL = "https://api.segment.io/v1/t";
const CONSENT_ONBOARDING_FLOW = "consent onboarding";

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

  private readonly acceptedEventProperties = () =>
    this.trackResponses
      .filter(response => response.status() === 200)
      .map(response => response.request().postDataJSON()?.properties);

  @step(
    "Expect every event Segment accepted to come from the consent screen with analytics opted out",
  )
  async expectOnlyConsentEventsReportingOptedOut() {
    await new Promise(resolve => setTimeout(resolve, INTERVAL.slow));
    const accepted = this.acceptedEventProperties();
    expect(
      new Set(accepted.map(properties => properties?.optInAnalytics)),
      `${SEGMENT_TRACK_URL} accepted an event that does not report optInAnalytics as false`,
    ).toEqual(new Set([false]));
    expect(
      new Set(accepted.map(properties => properties?.flow)),
      `${SEGMENT_TRACK_URL} accepted an event that does not come from the consent screen`,
    ).toEqual(new Set([CONSENT_ONBOARDING_FLOW]));
  }
}
