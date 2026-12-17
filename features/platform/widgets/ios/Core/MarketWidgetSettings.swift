import Foundation

struct MarketWidgetSettings: Codable, Equatable {
  static let smallKind = "MarketAssetWidget"
  static let rankedKind = "MarketRankingsWidget"
  private static let storageKey = "marketWidgetSettings"

  let enabled: Bool
  let ticker: String
  let isCrypto: Bool
  let fractionDigits: Int
  let locale: String
  var countervalueId: String? = nil

  static var sharedDefaults: UserDefaults? {
    guard let id = Bundle.main.bundleIdentifier else { return nil }
    let hostID = id.hasSuffix(".MarketWidgets") ? String(id.dropLast(".MarketWidgets".count)) : id
    return UserDefaults(suiteName: "group.\(hostID).widgets")
  }

  static func load(from defaults: UserDefaults? = sharedDefaults) -> Self? {
    guard let data = defaults?.data(forKey: storageKey) else { return nil }
    return try? JSONDecoder().decode(Self.self, from: data)
  }

  @discardableResult
  func save(to defaults: UserDefaults? = sharedDefaults) -> Bool {
    guard let defaults, self != Self.load(from: defaults),
      let data = try? JSONEncoder().encode(self)
    else { return false }
    defaults.set(data, forKey: Self.storageKey)
    return true
  }
}
