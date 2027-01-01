// swift-tools-version: 6.0
import PackageDescription

let package = Package(
  name: "NativePerformanceCore",
  platforms: [.iOS("16.4"), .macOS(.v13)],
  targets: [
    .target(name: "NativePerformanceCore", path: "ios/Core"),
    .testTarget(
      name: "NativePerformanceCoreTests",
      dependencies: ["NativePerformanceCore"],
      path: "Tests/NativePerformanceCoreTests"
    ),
  ],
  swiftLanguageModes: [.v5]
)
