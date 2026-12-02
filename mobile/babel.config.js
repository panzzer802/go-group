module.exports = function (api) {
  api.cache(true);
  return {
    // babel-preset-expo ya configura automáticamente el plugin de Reanimated/Worklets
    // (SDK 58). NativeWind necesita su jsxImportSource y su preset.
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
  };
};
