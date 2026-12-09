import { render, screen, within } from "@support/jest/devtools/web";
import { listFlagParams } from "./flagParams";
import { FlagParamsList } from "./FlagParamsList";

const renderParams = (params: Record<string, unknown>, defaults: Record<string, unknown> = {}) =>
  render(
    <FlagParamsList
      params={listFlagParams({ enabled: true, params }, { enabled: true, params: defaults })}
    />,
  );

const row = (key: string) => {
  const item = screen.getByText(key).closest("li");
  if (!item) throw new Error(`no row ${key}`);
  return within(item);
};

describe("FlagParamsList", () => {
  it("counts the active params", () => {
    renderParams({ analyticsBanner: true, hidden: false, excludedCurrencyIds: ["ripple"] });

    expect(screen.getByRole("region", { name: "Params" })).toHaveTextContent("2 active of 3");
  });

  it("shows a boolean param as On or Off", () => {
    renderParams({ analyticsBanner: true, hidden: false });

    expect(row("analyticsBanner").getByText("On")).toBeInTheDocument();
    expect(row("hidden").getByText("Off")).toBeInTheDocument();
  });

  it("shows the other values in compact JSON", () => {
    renderParams({ excludedCurrencyIds: ["ripple", "tron"], empty: [] });

    expect(row("excludedCurrencyIds").getByText('["ripple","tron"]')).toBeInTheDocument();
    expect(row("empty").getByText("[]")).toBeInTheDocument();
  });

  it("marks only the params that differ from the default", () => {
    renderParams(
      { analyticsBanner: true, hidden: false },
      { analyticsBanner: false, hidden: false },
    );

    expect(row("analyticsBanner").getByText("changed")).toBeInTheDocument();
    expect(row("hidden").queryByText("changed")).not.toBeInTheDocument();
  });

  it("renders nothing when the flag has no params", () => {
    renderParams({});

    expect(screen.queryByRole("region", { name: "Params" })).not.toBeInTheDocument();
  });
});
