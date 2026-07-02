const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const repoRoot = path.resolve(projectRoot, "..");
const demoModules = path.resolve(projectRoot, "node_modules");
const rootModules = path.join(repoRoot, "node_modules");

const config = getDefaultConfig(projectRoot);

// Watch the SDK source at the repo root so edits to ../src hot-reload.
config.watchFolders = [repoRoot];

// Resolve packages from the demo's node_modules.
config.resolver.nodeModulesPaths = [demoModules];

// The SDK source is symlinked from the repo root, which has its OWN node_modules
// (react-native 0.76 / react 18, for the SDK's Jest toolchain). When Metro
// bundles ../src, Node's hierarchical lookup would find that copy first — putting
// a SECOND react-native in the bundle and crashing at runtime with
// "PlatformConstants could not be found". Block the repo root's node_modules so
// that lookup fails and resolution falls through to extraNodeModules below.
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const rootModulesRE = new RegExp("^" + escape(rootModules + path.sep));
const prevBlockList = config.resolver.blockList;
config.resolver.blockList = prevBlockList
  ? [].concat(prevBlockList, rootModulesRE)
  : [rootModulesRE];

// With the repo root blocked, pin every bare import (react, react-native,
// expo-*, …) to the demo's single copy. extraNodeModules is a resolution
// fallback, so it only takes effect now that the root lookup is blocked.
config.resolver.extraNodeModules = new Proxy(
  {},
  { get: (_target, name) => path.join(demoModules, name.toString()) },
);

module.exports = config;
