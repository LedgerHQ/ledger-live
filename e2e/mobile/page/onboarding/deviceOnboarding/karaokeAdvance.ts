import { Step } from "jest-allure2-reporter/api";
import { waitForIosTransitionEnd } from "@e2e/helpers/commonHelpers";
import { byId } from "@e2e/helpers/elements/native";

const ABOVE_THE_PHRASES = { x: 40, y: 120 };

/** The full-screen tap area that moves every karaoke to its next phrase. */
export default class KaraokeAdvance {
  private readonly area = byId("karaoke-advance");
  private readonly line = (phrase: number) => byId(`karaoke-line-${phrase}`);

  @Step("Advance the karaoke past its phrase {{0}}")
  async advancePast(phrase: number) {
    await this.line(phrase).waitVisible();
    await waitForIosTransitionEnd();
    await this.area.tapAt(ABOVE_THE_PHRASES);
  }
}
