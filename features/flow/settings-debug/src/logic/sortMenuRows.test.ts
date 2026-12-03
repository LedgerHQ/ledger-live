import { sortMenuRows } from "./sortMenuRows";

const row = (id: string, title: string) => ({ id, title });
const titlesOf = (rows: readonly { title: string }[]) => rows.map(({ title }) => title);

describe("sortMenuRows", () => {
  it("orders the rows by title, not by id", () => {
    const rows = [row("queuedDrawers", "Successive drawers"), row("sendSuccess", "Send success")];

    expect(titlesOf(sortMenuRows(rows, "en"))).toEqual(["Send success", "Successive drawers"]);
  });

  it("ignores the case of the titles", () => {
    const rows = [row("swap", "swap"), row("lottie", "Lotties"), row("tooltip", "Tooltip")];

    expect(titlesOf(sortMenuRows(rows, "en"))).toEqual(["Lotties", "swap", "Tooltip"]);
  });

  it("keeps the legacy More rows last", () => {
    const rows = [row("moreFeatures", "More features"), row("videos", "Videos")];

    expect(titlesOf(sortMenuRows(rows, "en"))).toEqual(["Videos", "More features"]);
  });

  it("leaves the input untouched", () => {
    const rows = [row("b", "B"), row("a", "A")];

    sortMenuRows(rows, "en");

    expect(titlesOf(rows)).toEqual(["B", "A"]);
  });
});
