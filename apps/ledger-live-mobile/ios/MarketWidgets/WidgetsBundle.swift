import SwiftUI
import WidgetKit

@main
struct WidgetsBundle: WidgetBundle {
  var body: some Widget {
    BalanceWidget()
    MarketAssetWidget()
    MarketRankingsWidget()
    MarketSpikeWidget()
  }
}
