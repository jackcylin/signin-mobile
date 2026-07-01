const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const repoRoot = path.resolve(projectRoot, "..");
const demoModules = path.resolve(projectRoot, "node_modules");

const config = getDefaultConfig(projectRoot);

// Watch the SDK source at the repo root so edits to ../src hot-reload.
config.watchFolders = [repoRoot];

// Resolve packages ONLY from the demo's node_modules. The repo root has its own
// node_modules (react-native 0.76 / react 18 for the SDK's Jest toolchain); if
// Metro resolved those, the bundle would contain a second copy of react-native
// and the app would crash with "PlatformConstants could not be found" (the
// native binary is built against the demo's react-native).
config.resolver.nodeModulesPaths = [demoModules];

// The SDK is symlinked from the repo root, whose node_modules would otherwise be
// found by Node's upward resolution when bundling ../src. Pin every bare import
// (react, react-native, expo-*, …) to the demo's single copy so there is exactly
// one react-native in the bundle.
config.resolver.extraNodeModules = new Proxy(
  {},
  { get: (_target, name) => path.join(demoModules, name.toString()) },
);

module.exports = config;
