import { runMarketAssetWidgetTest } from "@e2e-mobile/specs/widgets.test";

runMarketAssetWidgetTest({
  appName: {
    ios: "LL [DEV]",
    android: process.env.PRODUCTION === "true" ? "LW [e2ePreRelease]" : "LW [e2e]",
  },
  asset: { name: "Bitcoin", currencyId: "bitcoin" },
  tmsLinks: [],
  tags: ["@ios", "@android", "@widgets"],
});
