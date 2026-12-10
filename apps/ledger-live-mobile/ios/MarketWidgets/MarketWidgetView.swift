import SwiftUI
import WidgetKit

struct MarketWidgetView: View {
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var colorScheme
  let entry: MarketEntry

  private var palette: MarketPalette {
    .init(dark: colorScheme == .dark)
  }

  private var sizeName: String {
    MarketWidgetSize.name(forFamily: String(describing: family)) ?? "large"
  }

  private var marketURL: URL {
    MarketWidgetLink.url(size: sizeName) ?? URL(string: "ledgerwallet://market")!
  }

  private func destination(of quote: MarketQuote) -> URL {
    quote.asset.destination(size: sizeName) ?? marketURL
  }

  var body: some View {
    Group {
      switch entry.state {
      case .quotes(let quotes, let settings, let cachedAt):
        let stale = cachedAt != nil
        if family == .systemSmall, let quote = quotes.first {
          small(quote, settings: settings, stale: stale)
            .widgetURL(destination(of: quote))
        } else {
          VStack(spacing: 0) {
            ForEach(quotes) { quote in
              if quote.id != quotes.first?.id { Spacer(minLength: 2) }
              Link(destination: destination(of: quote)) {
                row(quote, settings: settings, stale: stale)
              }
            }
            if stale { staleLabel }
          }
          .widgetURL(marketURL)
        }
      case .needsWallet:
        message("Open Ledger Wallet to set up Market.")
      case .disabled:
        message("Open Ledger Wallet to check Market availability.")
      case .unavailable:
        message("Market data is unavailable.")
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .padding(12)
    .containerBackground(palette.canvas, for: .widget)
  }

  private func message(_ message: LocalizedStringKey) -> some View {
    VStack(alignment: .leading, spacing: 6) {
      Text("Market")
        .font(.custom("Inter-SemiBold", size: 16))
        .foregroundStyle(palette.base)
      Text(message)
        .font(.custom("Inter-Medium", size: 12))
        .foregroundStyle(palette.muted)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .widgetURL(marketURL)
  }

  private var staleLabel: some View {
    Text("Last available data")
      .font(.custom("Inter-Medium", size: 9))
      .foregroundStyle(palette.muted)
      .lineLimit(1)
  }

  private func small(_ quote: MarketQuote, settings: MarketWidgetSettings, stale: Bool) -> some View
  {
    VStack(alignment: .leading, spacing: 0) {
      icon(quote, size: 40)
      Spacer(minLength: 4)
      Text(quote.asset.name)
        .font(.custom("Inter-Medium", size: 12))
        .foregroundStyle(palette.muted)
        .lineLimit(1)
      smallPrice(quote.price, settings: settings)
        .lineLimit(1)
        .minimumScaleFactor(0.5)
        .padding(.vertical, 3)
      HStack(spacing: 4) {
        trend(quote, settings: settings, size: 14)
        Text("· 1D")
          .font(.custom("Inter-Medium", size: 14))
          .foregroundStyle(palette.muted)
          .accessibilityHidden(true)
      }
      if stale { staleLabel }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .accessibilityElement(children: .combine)
  }

  private func row(_ quote: MarketQuote, settings: MarketWidgetSettings, stale: Bool) -> some View {
    HStack(spacing: 24) {
      HStack(spacing: 12) {
        icon(quote, size: 32)
        VStack(alignment: .leading, spacing: 4) {
          Text(quote.asset.name)
            .font(.custom("Inter-SemiBold", size: 12))
            .foregroundStyle(palette.base)
          Text(quote.asset.ticker.uppercased())
            .font(.custom("Inter-Medium", size: 12))
            .foregroundStyle(palette.muted)
        }
      }
      .frame(minWidth: 120, alignment: .leading)
      MarketSparkline(
        points: quote.points, color: palette.trend(quote.asset.priceChangePercentage24h)
      )
      .frame(maxWidth: .infinity)
      .frame(height: 40)
      .accessibilityHidden(true)
      VStack(alignment: .trailing, spacing: 4) {
        Text(formattedPrice(quote.price, settings: settings))
          .font(.custom("Inter-SemiBold", size: 12))
          .foregroundStyle(palette.base)
        trend(quote, settings: settings, size: 12)
      }
      .frame(minWidth: 68, alignment: .trailing)
      .minimumScaleFactor(0.7)
    }
    .lineLimit(1)
    .frame(maxWidth: .infinity, maxHeight: stale ? 40 : 42)
    .accessibilityElement(children: .combine)
  }

  @ViewBuilder
  private func icon(_ quote: MarketQuote, size: CGFloat) -> some View {
    Group {
      if let data = quote.cdnIcon, let image = UIImage(data: data) {
        Image(uiImage: image).resizable().scaledToFit()
      } else {
        Circle().fill(palette.muted.opacity(0.2)).overlay {
          Text(String(quote.asset.ticker.prefix(2)).uppercased())
            .font(.custom("Inter-SemiBold", size: size * 0.32))
            .foregroundStyle(palette.base)
        }
      }
    }
    .frame(width: size, height: size)
    .clipShape(Circle())
    .accessibilityHidden(true)
  }

  @ViewBuilder
  private func trend(_ quote: MarketQuote, settings: MarketWidgetSettings, size: CGFloat)
    -> some View
  {
    if let change = quote.asset.priceChangePercentage24h {
      let magnitude = (abs(change) / 100).formatted(
        .percent.precision(.fractionLength(2)).locale(Locale(identifier: settings.locale)))
      let signed = (change / 100).formatted(
        .percent.sign(strategy: .always(includingZero: false)).precision(.fractionLength(2))
          .locale(Locale(identifier: settings.locale)))
      HStack(spacing: 2) {
        if change != 0 {
          Image(size == 14 ? "trend-16" : "trend-12")
            .renderingMode(.template)
            .rotationEffect(.degrees(change < 0 ? 180 : 0))
            .accessibilityHidden(true)
        }
        Text(magnitude)
          .font(.custom("Inter-Medium", size: size))
      }
      .foregroundStyle(palette.trend(change))
      .accessibilityElement(children: .ignore)
      .accessibilityLabel(Text("1-day change: \(signed)"))
    } else {
      Text("—")
        .font(.custom("Inter-Medium", size: size))
        .foregroundStyle(palette.muted)
        .accessibilityLabel("1-day change unavailable")
    }
  }

  private func formattedPrice(_ price: Double?, settings: MarketWidgetSettings) -> String {
    guard let price else { return "—" }
    let locale = Locale(identifier: settings.locale)
    let precision = max(0, min(8, settings.fractionDigits))
    let digits = price > 0 && price < 0.01 ? max(precision, 6) : precision
    if settings.isCrypto {
      let number = price.formatted(.number.precision(.fractionLength(0...digits)).locale(locale))
      return "\(number) \(settings.ticker)"
    }
    return price.formatted(
      .currency(code: settings.ticker).precision(.fractionLength(digits)).locale(locale))
  }

  private func smallPrice(_ price: Double?, settings: MarketWidgetSettings) -> Text {
    let formatted = formattedPrice(price, settings: settings)
    let separator = Locale(identifier: settings.locale).decimalSeparator ?? "."
    var attributed = AttributedString(formatted)
    attributed.font = .custom("Inter-SemiBold", size: 28)
    attributed.foregroundColor = palette.base
    attributed.kern = -1.5
    if let range = attributed.range(of: separator),
      attributed[range.upperBound...].characters.first?.isNumber == true
    {
      let end =
        attributed[range.upperBound...].characters.firstIndex(where: { !$0.isNumber })
        ?? attributed.endIndex
      let decimal = range.lowerBound..<end
      attributed[decimal].font = .custom("Inter-SemiBold", size: 20)
      attributed[decimal].foregroundColor = palette.muted
      attributed[decimal].kern = -1
    }
    return Text(attributed)
  }
}

private struct MarketPalette {
  let dark: Bool
  var canvas: Color { dark ? .black : .white }
  var base: Color { dark ? .white : .black }
  var muted: Color { color(dark ? 0x9c9c9c : 0x6a6a6a) }

  func trend(_ change: Double?) -> Color {
    guard let change, change != 0 else { return muted }
    return change > 0
      ? color(dark ? 0x70cb5d : 0x32632a) : color(dark ? 0xff8486 : 0x9a2b2d)
  }

  private func color(_ hex: UInt32) -> Color {
    Color(
      red: Double(hex >> 16) / 255, green: Double((hex >> 8) & 255) / 255,
      blue: Double(hex & 255) / 255)
  }
}

private struct MarketSparkline: View {
  let points: [MarketPoint]
  let color: Color

  var body: some View {
    Canvas { context, size in
      guard let min = points.map(\.price).min(), let max = points.map(\.price).max(),
        let first = points.first, let last = points.last, last.timestamp > first.timestamp
      else { return }
      let span = last.timestamp - first.timestamp
      let inset: CGFloat = 1
      let vertices = points.map { point in
        CGPoint(
          x: inset + (size.width - 2 * inset) * (point.timestamp - first.timestamp) / span,
          y: inset + (size.height - 2 * inset)
            * (max == min ? 0.5 : 1 - (point.price - min) / (max - min)))
      }
      var line = Path()
      line.addLines(vertices)
      var area = line
      area.addLine(to: CGPoint(x: vertices[vertices.count - 1].x, y: size.height))
      area.addLine(to: CGPoint(x: vertices[0].x, y: size.height))
      area.closeSubpath()
      context.fill(
        area,
        with: .linearGradient(
          Gradient(colors: [color.opacity(0.27), color.opacity(0)]),
          startPoint: .zero, endPoint: CGPoint(x: 0, y: size.height)))
      context.stroke(
        line, with: .color(color),
        style: StrokeStyle(lineWidth: 1.2, lineCap: .round, lineJoin: .round))
    }
  }
}
