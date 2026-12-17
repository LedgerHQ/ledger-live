require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "FeaturesPlatformWidgets"
  # Fixed: a release bump of the package must not change Podfile.lock (`pod install --deployment`)
  s.version      = "0.0.0"
  s.summary      = package["description"]
  s.homepage     = "https://github.com/LedgerHQ/ledger-live/tree/develop/features/platform/widgets"
  s.license      = "MIT"
  s.authors      = "Ledger SAS"
  s.source       = { :git => "https://github.com/LedgerHQ/ledger-live.git" }

  s.platforms    = { :ios => "16.4" }
  s.swift_version = "5.0"
  # The app side only: the widget extension compiles ios/ directly from the Xcode project.
  s.source_files = "ios/Bridge/**/*.{m,swift}", "ios/Core/*.swift", "ios/Market/Data/**/*.swift",
                   "ios/Balance/Data/**/*.swift"
  s.frameworks   = "WidgetKit"

  s.dependency "React-Core"
end
