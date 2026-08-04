module.exports = function (api) {
  api.cache(true);

  const production = process.env.NODE_ENV === 'production';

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
          alias: { '@': './src' },
          extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
        },
      ],
      'react-native-worklets/plugin',
    ],
  };
};
