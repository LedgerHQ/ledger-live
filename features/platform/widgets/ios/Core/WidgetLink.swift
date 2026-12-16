import Foundation

enum MarketWidgetSize {
  static func name(forFamily family: String) -> String? {
    switch family {
    case "systemSmall": "small"
    case "systemMedium": "large"
    case "systemLarge", "systemExtraLarge": "xlarge"
    default: nil
    }
  }
}

enum WidgetLink {
  static func url(
    host: String, path: String = "", widget: String, size: String, extra: [String: String] = [:]
  ) -> URL? {
    let trackData = extra.merging(["widget": widget, "size": size]) { _, fixed in fixed }
    guard
      let json = try? JSONSerialization.data(withJSONObject: trackData, options: [.sortedKeys])
    else { return nil }

    var components = URLComponents()
    components.scheme = "ledgerwallet"
    components.host = host
    components.path = path
    components.queryItems = [
      URLQueryItem(name: "ajs_prop_source", value: "widget"),
      URLQueryItem(name: "ajs_prop_campaign", value: widget),
      URLQueryItem(name: "ajs_prop_track_data", value: String(decoding: json, as: UTF8.self)),
    ]
    return components.url
  }
}
