import { runMarketAssetWidgetTest } from "@e2e-mobile/specs/widgets.test";

runMarketAssetWidgetTest({
  appName: { ios: "LL [DEV]", android: "LW [e2e]" },
  asset: { name: "Bitcoin", currencyId: "bitcoin" },
  tmsLinks: [],
  tags: ["@ios", "@android", "@widgets"],
});
