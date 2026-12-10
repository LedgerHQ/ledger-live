// swift-tools-version: 5.9
import PackageDescription

let package = Package(
  name: "MarketWidgetCore",
  platforms: [.macOS(.v13), .iOS(.v17)],
  targets: [
    .target(name: "MarketWidgetCore", path: "Core"),
    .testTarget(name: "MarketWidgetCoreTests", dependencies: ["MarketWidgetCore"], path: "Tests"),
  ])
