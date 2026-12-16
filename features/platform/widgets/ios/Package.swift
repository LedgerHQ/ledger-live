// swift-tools-version: 5.9
import PackageDescription

let package = Package(
  name: "WidgetsCore",
  platforms: [.macOS(.v13), .iOS(.v17)],
  targets: [
    .target(
      name: "WidgetsCore", path: ".",
      exclude: ["Bridge", "Core/UI", "Market/UI", "Balance/UI", "Resources", "Tests"],
      sources: ["Core", "Market/Data", "Balance/Data"]),
    .testTarget(name: "WidgetsCoreTests", dependencies: ["WidgetsCore"], path: "Tests"),
  ])
