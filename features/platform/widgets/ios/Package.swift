// swift-tools-version: 5.9
import PackageDescription

let package = Package(
  name: "Widgets",
  platforms: [.iOS(.v17)],
  targets: [
    .target(
      name: "Widgets", path: ".",
      exclude: ["Bridge", "Resources", "Tests"],
      sources: ["Core", "Market", "Balance"]),
    .testTarget(name: "WidgetsTests", dependencies: ["Widgets"], path: "Tests"),
  ])
