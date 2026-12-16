import AppIntents
import Foundation

@available(iOS 17.0, *)
struct SelectMarketAssetIntent: WidgetConfigurationIntent {
  static let title: LocalizedStringResource = "Market Asset"
  static let description = IntentDescription("Choose the asset to display on your Home Screen.")
  static let defaultAssetID = "bitcoin"

  @Parameter(title: "Asset", optionsProvider: MarketAssetOptions())
  var assetID: String?

  var selectedAssetID: String { assetID ?? Self.defaultAssetID }
}

struct MarketAssetOptions: DynamicOptionsProvider {
  func results() async throws -> IntentItemCollection<String> {
    guard MarketWidgetSettings.load()?.enabled == true else { return .empty }
    let assets = try await MarketClient().assets(currency: "usd", count: 50)
    return IntentItemCollection(sections: [
      IntentItemSection(
        items: assets.map { asset in
          IntentItem(asset.id, title: "\(asset.name)", subtitle: "\(asset.ticker.uppercased())")
        })
    ])
  }
}
