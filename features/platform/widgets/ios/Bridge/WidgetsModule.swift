import Foundation
import React
import WidgetKit

@objc(WidgetsModule)
final class WidgetsModule: NSObject {
  @objc static func requiresMainQueueSetup() -> Bool { false }

  @objc(updateSettings:ticker:countervalueId:isCrypto:fractionDigits:locale:)
  func updateSettings(
    _ enabled: Bool, ticker: String, countervalueId: String, isCrypto: Bool, fractionDigits: Int,
    locale: String
  ) {
    let settings = MarketWidgetSettings(
      enabled: enabled, ticker: ticker, isCrypto: isCrypto, fractionDigits: fractionDigits,
      locale: locale, countervalueId: countervalueId)
    guard settings.save() else { return }
    WidgetCenter.shared.reloadTimelines(ofKind: MarketWidgetSettings.smallKind)
    WidgetCenter.shared.reloadTimelines(ofKind: MarketWidgetSettings.rankedKind)
  }

  @objc(updateBalance:)
  func updateBalance(_ snapshot: String) {
    let data = Data(snapshot.utf8)
    let confirmed =
      (try? JSONSerialization.jsonObject(with: data) as? [String: Any])?["confirmed"] as? Bool
      ?? true
    guard
      let balance = try? JSONDecoder().decode(BalanceWidgetSnapshot.self, from: data),
      balance.save(confirmed: confirmed)
    else { return }
    WidgetCenter.shared.reloadTimelines(ofKind: BalanceWidgetSnapshot.kind)
  }

  @objc(syncInstalledWidgets:rejecter:)
  func syncInstalledWidgets(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    WidgetCenter.shared.getCurrentConfigurations { result in
      switch result {
      case .success(let widgets):
        let current = widgets.compactMap {
          InstalledMarketWidget(kind: $0.kind, family: String(describing: $0.family))
        }
        let changes = MarketWidgetInstalls.sync(current: current)
        resolve([
          "added": changes.added.map(\.dictionary),
          "removed": changes.removed.map(\.dictionary),
        ])
      case .failure(let error):
        reject("widgets_unavailable", error.localizedDescription, error)
      }
    }
  }
}
