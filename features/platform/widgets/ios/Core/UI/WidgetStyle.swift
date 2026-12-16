import SwiftUI

struct WidgetPalette {
  let dark: Bool
  var canvas: Color { dark ? .black : .white }
  var base: Color { dark ? .white : .black }
  var muted: Color { color(dark ? 0x9c9c9c : 0x6a6a6a) }

  func trend(_ change: Double?) -> Color {
    guard let change, change != 0 else { return muted }
    return change > 0
      ? color(dark ? 0x70cb5d : 0x32632a) : color(dark ? 0xff8486 : 0x9a2b2d)
  }

  func amount(_ formatted: String, decimalSeparator: String) -> Text {
    var attributed = AttributedString(formatted)
    attributed.font = .custom("Inter-SemiBold", size: 28)
    attributed.foregroundColor = base
    attributed.kern = -1.5
    if let range = attributed.range(of: decimalSeparator),
      attributed[range.upperBound...].characters.first?.isNumber == true
    {
      let end =
        attributed[range.upperBound...].characters.firstIndex(where: { !$0.isNumber })
        ?? attributed.endIndex
      let decimal = range.lowerBound..<end
      attributed[decimal].font = .custom("Inter-SemiBold", size: 20)
      attributed[decimal].foregroundColor = muted
      attributed[decimal].kern = -1
    }
    return Text(attributed)
  }

  var control: Color { dark ? color(0x1f1f1f) : color(0xf0f0f0) }

  func color(_ hex: UInt32) -> Color {
    Color(
      red: Double(hex >> 16) / 255, green: Double((hex >> 8) & 255) / 255,
      blue: Double(hex & 255) / 255)
  }
}

struct WidgetSparkline: View {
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
