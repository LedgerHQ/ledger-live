import { runEmptyBalanceWidgetTest } from "@e2e-mobile/specs/widgets.test";

runEmptyBalanceWidgetTest({
  appName: {
    ios: "LL [DEV]",
    android: process.env.PRODUCTION === "true" ? "LW [e2ePreRelease]" : "LW [e2e]",
  },
  emptyBalanceAction: "Deposit",
  tmsLinks: [],
  tags: ["@ios", "@android", "@widgets"],
});
