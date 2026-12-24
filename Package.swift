// swift-tools-version: 6.0
import PackageDescription

// Used by React Native's Swift Package Manager autolinking (0.88 and newer).
// CocoaPods apps use tentap.podspec.
//
// The two package paths are relative to build/generated/autolinking/libs/tentap
// in the app, so they do not resolve in a bare clone.
let package = Package(
    name: "tentap",
    platforms: [.iOS("15.1")],
    products: [
        .library(name: "tentap", targets: ["tentap"]),
    ],
    dependencies: [
        .package(name: "ReactNative", path: "../../../../xcframeworks"),
        .package(name: "React-GeneratedCode", path: "../../../ios"),
    ],
    targets: [
        .target(
            name: "tentap",
            dependencies: [
                .product(name: "ReactHeaders", package: "ReactNative"),
                .product(name: "ReactNativeHeaders", package: "ReactNative"),
                .product(name: "ReactNativeDependenciesHeaders", package: "ReactNative"),
                .product(name: "ReactAppHeaders", package: "React-GeneratedCode"),
            ],
            path: "ios",
            publicHeadersPath: ".",
            cSettings: [
                .define("RCT_NEW_ARCH_ENABLED", to: "1"),
            ],
            cxxSettings: [
                .define("RCT_NEW_ARCH_ENABLED", to: "1"),
                .define("DEBUG", .when(configuration: .debug)),
                .define("NDEBUG", .when(configuration: .release)),
            ],
            linkerSettings: [
                .linkedFramework("WebKit"),
            ]
        ),
    ],
    cxxLanguageStandard: .cxx20
)
