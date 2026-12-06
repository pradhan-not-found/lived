// Keep Metro out of the Next.js landing page (its own package and node_modules).
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
const landing = path.resolve(__dirname, 'landing').replace(/[/\]/g, '[/\\]');
config.resolver.blockList = [new RegExp(`${landing}[/\\].*`)];

module.exports = config;
