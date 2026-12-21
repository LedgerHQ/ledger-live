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

struct MarketAssetEntity: AppEntity {
  static let typeDisplayRepresentation: TypeDisplayRepresentation = "Asset"
  static let defaultQuery = MarketAssetQuery()

  let id: String
  let name: String
  let ticker: String

  var displayRepresentation: DisplayRepresentation {
    DisplayRepresentation(title: "\(name)", subtitle: "\(ticker.uppercased())")
  }

  init(_ asset: MarketAsset) {
    id = asset.id
    name = asset.name
    ticker = asset.ticker
  }
}

struct MarketAssetQuery: EntityStringQuery {
  func entities(for identifiers: [String]) async throws -> [MarketAssetEntity] {
    guard !identifiers.isEmpty else { return [] }
    let assets = try await MarketClient().assets(
      currency: "usd", count: 50, id: identifiers.joined(separator: ","))
    let byID = Dictionary(assets.map { ($0.id, MarketAssetEntity($0)) }) { first, _ in first }
    return identifiers.compactMap { byID[$0] }
  }

  func entities(matching string: String) async throws -> [MarketAssetEntity] {
    try await MarketClient().assets(currency: "usd", count: 50, search: string)
      .map(MarketAssetEntity.init)
  }

  func suggestedEntities() async throws -> [MarketAssetEntity] {
    try await MarketClient().assets(currency: "usd", count: 50).map(MarketAssetEntity.init)
  }
}

@available(iOS 17.0, *)
struct SelectMarketAssetsIntent: WidgetConfigurationIntent {
  static let title: LocalizedStringResource = "Market"
  static let description = IntentDescription("Choose the assets to display on your Home Screen.")

  @Parameter(title: "Top assets", default: true)
  var showTopAssets: Bool

  @Parameter(
    title: "Assets",
    size: [.systemSmall: 1, .systemMedium: 3, .systemLarge: 6, .systemExtraLarge: 6])
  var assets: [MarketAssetEntity]?

  static var parameterSummary: some ParameterSummary {
    When(\.$showTopAssets, .equalTo, true) {
      Summary { \.$showTopAssets }
    } otherwise: {
      Summary {
        \.$showTopAssets
        \.$assets
      }
    }
  }
}
