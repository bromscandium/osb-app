module.exports = function (api) {
  api.cache(true);

  // Diagnostics can be kept in a release build when one is being debugged;
  // console output is stripped otherwise, where it leaked sandbox paths.
  const production =
    process.env.NODE_ENV === 'production' && !process.env.OSB_KEEP_LOGS;

  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    plugins: [
      ...(production ? ['transform-remove-console'] : []),
      ['inline-import', { extensions: ['.sql'] }],
      [
        'module-resolver',
        {
          alias: { '@': './src', '@modules': './modules' },
          extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
        },
      ],
      'react-native-worklets/plugin',
    ],
  };
};
