// Test stub for react-native-svg — the real package is a native module the app
// installs (peerDependency), but unit tests only need SvgXml to render as a plain
// host node so we can assert an icon is present.
const React = require("react");
const { View } = require("react-native");

const SvgXml = (props) => React.createElement(View, props);

module.exports = { SvgXml, default: { SvgXml } };
